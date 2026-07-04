// src/components/ui/cards/EventDetailsCard.tsx — lifecycle-driven: Upcoming → Happening → Ended
"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@heroui/react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  Users,
  MapPin,
  Crown,
  Trash2,
  Pencil,
  MessageCircle,
  CalendarOff,
  X,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";
import { apiFetch } from "@/lib/api";
import { ActivityIcon } from "../icons/Icons";
import { ActivityId } from "@/data/activities";
import {
  EventActivityApi,
  EventStateApi,
  EventReviewsResponseApi,
  fetchEventReviews,
  deleteEventReview,
} from "@/lib/api/events";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import { countdownFa, relativeFa } from "@/lib/date";

import LivingPin from "@/components/ui/brand/LivingPin";
import AttendeeRoster from "@/components/ui/media/AttendeeRoster";
import StarRating from "@/components/ui/feedback/StarRating";
import RatingInput from "@/components/ui/forms/RatingInput";
import ReviewCard from "@/components/ui/cards/ReviewCard";
import ConfirmDialog from "@/components/ui/feedback/ConfirmDialog";
import HostCredibilityCard from "@/components/profile/HostCredibilityCard";

export type MemberRole = "HOST" | "PARTICIPANT" | "REMOVED";

export type Member = {
  memberId: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  role?: MemberRole;
};

export type EventDetailsCardProps = {
  id: ActivityId;
  name: string;
  description: string;
  activity: EventActivityApi;
  startDateTime: string;
  startTimeIso?: string;
  endTimeIso?: string;
  state: EventStateApi;
  hasEnded: boolean;
  capacity: number;
  membersCount: number;
  locationName: string;
  latitude?: number;
  longitude?: number;
  members: Member[];
  removedMembers?: Member[];
  initialIsMember: boolean;
  errorMessage?: string;
  isHost?: boolean;
};

type ReviewItem = {
  id: string;
  name: string;
  avatarUrl?: string;
  rating: number;
  comment?: string;
  dateLabel?: string;
  isMine: boolean;
};

const fa = (n: number) => n.toLocaleString("fa-IR");
const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000; // mirrors backend fallback for legacy rows

function formatJalali(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function reviewerName(profile?: { firstName: string | null; lastName: string | null } | null) {
  const n = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim();
  return n || "کاربر";
}

// HH:MM in Persian numerals; "—" when the moment is missing/invalid.
function timeFa(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

function toReviewItems(data: EventReviewsResponseApi): ReviewItem[] {
  return (data.reviews ?? []).map((r) => ({
    id: r.id,
    name: reviewerName(r.profile),
    avatarUrl: r.profile?.avatarUrl ?? undefined,
    rating: Number(r.rating ?? 0),
    comment: r.description ?? "",
    dateLabel: formatJalali(r.createdAt),
    isMine: Boolean(r.isMine),
  }));
}

export default function EventDetailsCard({
  id,
  name,
  description,
  activity,
  startDateTime,
  startTimeIso,
  endTimeIso,
  state: serverState,
  hasEnded,
  capacity,
  membersCount,
  locationName,
  latitude,
  longitude,
  members,
  removedMembers = [],
  initialIsMember,
  errorMessage,
  isHost = false,
}: EventDetailsCardProps) {
  const router = useRouter();
  const reduce = useReducedMotion();

  const [isMember, setIsMember] = useState(initialIsMember);
  const [isJoining, setIsJoining] = useState(false);

  const [localMembers, setLocalMembers] = useState<Member[]>(members);
  const [localRemovedMembers, setLocalRemovedMembers] =
    useState<Member[]>(removedMembers);
  const [localMembersCount, setLocalMembersCount] = useState<number>(membersCount);

  const [removeMode, setRemoveMode] = useState(false);
  const [removedListOpen, setRemovedListOpen] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [allowingMemberId, setAllowingMemberId] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  // server-persisted end flag — reload-safe (was a throwaway local boolean before)
  const [hostEnded, setHostEnded] = useState(Boolean(hasEnded));
  const [now, setNow] = useState<number>(() => Date.now());

  // scroll-linked hero collapse: the big hero eases into a compact rectangle as the
  // body scrolls. Per the animation brief we drive only opacity + transform (GPU),
  // mapped continuously off scroll position — no height/padding animation.
  const bodyRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: bodyRef });
  const COLLAPSE = 132; // px of scroll over which the hero folds away
  const heroOpacity = useTransform(scrollY, [0, COLLAPSE], [1, 0]);
  const heroScale = useTransform(scrollY, [0, COLLAPSE], [1, 0.96]);
  const heroY = useTransform(scrollY, [0, COLLAPSE], [0, -18]);
  const barContentOpacity = useTransform(scrollY, [COLLAPSE * 0.45, COLLAPSE], [0, 1]);
  const barBgOpacity = useTransform(scrollY, [COLLAPSE * 0.3, COLLAPSE * 0.85], [0, 1]);

  // reviews
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [writeMode, setWriteMode] = useState(false);
  const [draftRating, setDraftRating] = useState(0);
  const [draftComment, setDraftComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deleteReviewOpen, setDeleteReviewOpen] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);

  useEffect(() => {
    setLocalMembers(members);
    setLocalRemovedMembers(removedMembers);
    setLocalMembersCount(membersCount);
    setIsMember(initialIsMember);
    setHostEnded(Boolean(hasEnded));
    setNow(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const startMs = useMemo(() => {
    const raw = startTimeIso ?? startDateTime;
    const d = raw ? new Date(raw) : null;
    return d && !Number.isNaN(d.getTime()) ? d.getTime() : null;
  }, [startTimeIso, startDateTime]);

  const endMs = useMemo(() => {
    if (endTimeIso) {
      const d = new Date(endTimeIso);
      if (!Number.isNaN(d.getTime())) return d.getTime();
    }
    return startMs != null ? startMs + DEFAULT_DURATION_MS : null;
  }, [endTimeIso, startMs]);

  // advance `now` across the start/end boundaries so the lifecycle transitions live
  useEffect(() => {
    const bounds = [startMs, endMs].filter((t): t is number => typeof t === "number");
    const timers: ReturnType<typeof setTimeout>[] = [];
    const nowT = Date.now();
    for (const t of bounds) {
      const delay = t - nowT + 500;
      if (delay > 0 && delay < 2_147_000_000) {
        timers.push(setTimeout(() => setNow(Date.now()), delay));
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [startMs, endMs]);

  // ---- lifecycle (single source of truth) ----
  const isEnded =
    hostEnded || serverState === "ENDED" || (endMs != null && now >= endMs);
  const isHappening = !isEnded && startMs != null && now >= startMs;
  const isUpcoming = !isEnded && !isHappening;

  // fetch reviews (public list; opens once ended)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchEventReviews(id);
        if (!alive) return;
        setReviews(toReviewItems(data));
        setAvgRating(Number(data.average ?? 0));
      } catch {
        /* reviews are optional; ignore */
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const isFull = useMemo(
    () => capacity > 0 && localMembersCount >= capacity,
    [capacity, localMembersCount]
  );

  const fillFraction = capacity > 0 ? localMembersCount / capacity : 0;

  const hostMember = useMemo(
    () => localMembers.find((m) => m.role === "HOST"),
    [localMembers]
  );

  // roster + manage list EXCLUDE the host (host is featured in the credibility card)
  const rosterMembers = useMemo(
    () => localMembers.filter((m) => m.role !== "HOST"),
    [localMembers]
  );

  const canHostDeleteBeforeStart = isHost && isUpcoming;
  const canEnd = isHost && isHappening;
  const canReview = isMember && isEnded;
  const myReview = useMemo(() => reviews.find((r) => r.isMine), [reviews]);

  const mapsUrl = useMemo(() => {
    if (latitude != null && longitude != null) {
      return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      locationName
    )}`;
  }, [latitude, longitude, locationName]);

  function openInGoogleMaps() {
    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  }

  async function handleJoinClick() {
    if (isMember || isJoining || !isUpcoming) return;
    if (isFull) {
      showRehashToast({ message: "ظرفیت این رویداد تکمیل شده است.", type: "warning" });
      return;
    }
    try {
      setIsJoining(true);
      const res = await apiFetch(`/events/${id}/join`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.ok) {
        setIsMember(true);
        setLocalMembersCount((p) => p + 1);
        showRehashToast({ message: "با موفقیت به رویداد پیوستید.", type: "success" });
        return;
      }
      if (res.status === 409 || res.status === 400) {
        showRehashToast({ message: "امکان پیوستن به این رویداد نیست.", type: "warning" });
        return;
      }
      showRehashToast({ message: "خطایی در پیوستن به رویداد رخ داد.", type: "error" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleLeaveEvent() {
    if (!isMember || isHost || isJoining || isEnded) return;
    try {
      setIsJoining(true);
      const res = await apiFetch(`/events/${id}/leave`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        showRehashToast({ message: "خطایی در ترک رویداد رخ داد.", type: "error" });
        return;
      }
      setIsMember(false);
      setLocalMembersCount((p) => Math.max(0, p - 1));
      showRehashToast({ message: "از رویداد خارج شدید.", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function confirmDeleteEvent() {
    if (!isHost) return;
    if (!canHostDeleteBeforeStart) {
      showRehashToast({
        message: "فقط قبل از شروع رویداد می‌توانید آن را حذف کنید.",
        type: "warning",
      });
      return;
    }
    try {
      setIsJoining(true);
      const res = await apiFetch(`/events/${id}`, { method: "DELETE" });
      if (!res.ok) {
        showRehashToast({ message: "حذف رویداد با خطا مواجه شد.", type: "error" });
        return;
      }
      showRehashToast({ message: "رویداد حذف شد.", type: "success" });
      setDeleteOpen(false);
      router.push("/");
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function confirmEndEvent() {
    if (!isHost) return;
    try {
      setIsJoining(true);
      const res = await apiFetch(`/events/${id}/end`, { method: "PATCH" });
      if (!res.ok) {
        showRehashToast({ message: "پایان دادن رویداد با خطا مواجه شد.", type: "error" });
        return;
      }
      // drive off the server's persisted state — survives reload
      setHostEnded(true);
      setEndOpen(false);
      showRehashToast({ message: "رویداد پایان یافت.", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!isHost) return;
    try {
      setRemovingMemberId(memberId);
      const res = await apiFetch(`/events/${id}/remove`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });
      if (!res.ok) {
        showRehashToast({ message: "حذف کاربر از رویداد با خطا مواجه شد.", type: "error" });
        return;
      }
      const removed = localMembers.find((m) => m.memberId === memberId);
      setLocalMembers((p) => p.filter((m) => m.memberId !== memberId));
      if (removed) {
        setLocalRemovedMembers((p) => [{ ...removed, role: "REMOVED" }, ...p]);
      }
      setLocalMembersCount((p) => Math.max(0, p - 1));
      showRehashToast({ message: "کاربر با موفقیت حذف شد", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setRemovingMemberId(null);
    }
  }

  async function handleAllowRejoin(memberId: string) {
    if (!isHost) return;
    try {
      setAllowingMemberId(memberId);
      const res = await apiFetch(`/events/${id}/allow`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });
      if (!res.ok) {
        showRehashToast({
          message: "خارج کردن کاربر از لیست حذف‌شده‌ها با خطا مواجه شد.",
          type: "error",
        });
        return;
      }
      setLocalRemovedMembers((p) => p.filter((m) => m.memberId !== memberId));
      showRehashToast({ message: "کاربر می‌تواند دوباره بپیوندد.", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setAllowingMemberId(null);
    }
  }

  function openWrite() {
    if (myReview) {
      setDraftRating(myReview.rating || 0);
      setDraftComment(myReview.comment || "");
    } else {
      setDraftRating(0);
      setDraftComment("");
    }
    setWriteMode(true);
  }

  async function submitReview() {
    if (draftRating < 1) {
      showRehashToast({ message: "لطفاً امتیاز را انتخاب کنید.", type: "warning" });
      return;
    }
    try {
      setSubmittingReview(true);
      const editing = Boolean(myReview);
      const res = await apiFetch(`/events/${id}/reviews`, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({ rating: draftRating, description: draftComment.trim() }),
      });
      if (!res.ok) {
        const msg =
          res.status === 409
            ? "شما قبلاً برای این رویداد نظر ثبت کرده‌اید."
            : "ثبت نظر انجام نشد.";
        showRehashToast({ message: msg, type: "error" });
        return;
      }
      showRehashToast({ message: "نظر شما ثبت شد. ممنون!", type: "success" });
      setWriteMode(false);
      setDraftRating(0);
      setDraftComment("");
      // refetch the public list so the new/edited review appears
      try {
        const data = await fetchEventReviews(id);
        setReviews(toReviewItems(data));
        setAvgRating(Number(data.average ?? 0));
      } catch {
        /* ignore */
      }
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setSubmittingReview(false);
    }
  }

  async function confirmDeleteReview() {
    try {
      setDeletingReview(true);
      await deleteEventReview(id);
      showRehashToast({ message: "نظر شما حذف شد.", type: "success" });
      setDeleteReviewOpen(false);
      setWriteMode(false);
      setDraftRating(0);
      setDraftComment("");
      try {
        const data = await fetchEventReviews(id);
        setReviews(toReviewItems(data));
        setAvgRating(Number(data.average ?? 0));
      } catch {
        /* ignore */
      }
    } catch {
      showRehashToast({ message: "حذف نظر انجام نشد.", type: "error" });
    } finally {
      setDeletingReview(false);
    }
  }

  if (errorMessage) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-canvas px-6">
        <div className="max-w-md rounded-[var(--radius-lg)] border border-line bg-surface p-4 shadow-elev-1">
          <RehashText className="text-center text-sm font-medium text-danger">
            {errorMessage}
          </RehashText>
        </div>
      </div>
    );
  }

  // ---- time label (per lifecycle) — neutral white, gold stays reserved for CTAs ----
  const timeRemainingLabel = isEnded
    ? "پایان‌یافته"
    : isHappening
      ? "در حال برگزاری"
      : countdownFa(startTimeIso) || "به‌زودی";

  return (
    <div className="relative flex h-full w-full flex-col overflow-x-hidden bg-canvas" dir="rtl">
      {/* ---------------- Scroll surface: collapsing hero + editorial body ---------------- */}
      <div ref={bodyRef} className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="relative z-10">
          {/* compact sticky bar — the "rectangle" the hero eases into */}
          <div className="sticky top-0 z-20 flex h-[72px] items-center px-2">
            <motion.div
              aria-hidden
              style={{ opacity: barBgOpacity }}
              className="absolute inset-0 -z-10 overflow-hidden rounded-b-[20px] shadow-elev-2"
            >
              <div className="absolute inset-0" style={{ background: "var(--grad-twilight)" }} />
              {isEnded && <div className="absolute inset-0 bg-navy-950/40" />}
            </motion.div>

            <RehashBackLink href="/" variant="glass" />

            <motion.div
              style={{ opacity: barContentOpacity }}
              className="pointer-events-none absolute inset-y-0 left-3 right-14 flex items-center gap-2.5"
            >
              <LivingPin size={34} fill={fillFraction}>
                <ActivityIcon type={activity.id} className="h-4 w-4" />
              </LivingPin>
              <span className="min-w-0 flex-1 truncate text-right font-display text-subhead font-bold text-white">
                {name}
              </span>
              <span className="shrink-0 text-caption font-semibold text-white/85">
                {timeRemainingLabel}
              </span>
            </motion.div>
          </div>

          {/* big hero — pulled up under the bar; fades + lifts away on scroll */}
          <motion.div
            style={{
              background: "var(--grad-twilight)",
              opacity: heroOpacity,
              ...(reduce ? {} : { scale: heroScale, y: heroY }),
            }}
            className="relative -mt-[72px] origin-top rounded-b-[28px] px-5 pb-6 pt-[72px] text-center shadow-elev-2 will-change-transform"
          >
            {/* ended → cool the twilight (drop the gold warmth) + dim */}
            {isEnded && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-b-[28px]"
                style={{
                  background:
                    "linear-gradient(to bottom, rgba(0,29,61,0.58), rgba(0,29,61,0.80))",
                }}
              />
            )}

            <div className="relative flex flex-col items-center">
              <LivingPin size={72} fill={fillFraction} live={isHappening} groundRing>
                <ActivityIcon type={activity.id} className={`h-7 w-7 ${isEnded ? "opacity-80" : ""}`} />
              </LivingPin>

              <h1 className="mt-3 line-clamp-2 font-display text-title font-extrabold leading-tight text-white">
                {name}
              </h1>

              {/* focal line — the two primaries: name (above) + time-left / ended stamp */}
              {isEnded ? (
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-label font-bold tracking-wide text-white/90">
                    <CalendarOff className="h-3.5 w-3.5" />
                    پایان‌یافته
                  </span>
                  {relativeFa(endTimeIso) && (
                    <span className="text-caption text-white/55">{relativeFa(endTimeIso)}</span>
                  )}
                </div>
              ) : (
                <div className="mt-1.5 flex max-w-full items-center justify-center gap-2 text-subhead">
                  <span className="shrink-0 font-bold text-white">{timeRemainingLabel}</span>
                  <span className="text-white/35">·</span>
                  <span className="truncate text-body text-white/75">{activity.name}</span>
                </div>
              )}

              {/* three equal info blocks — capacity · start · end */}
              <div className="mt-4 grid w-full max-w-[19rem] grid-cols-3 gap-2">
                <HeroStat
                  label="ظرفیت"
                  value={`${fa(localMembersCount)}/${fa(capacity)}`}
                  icon={<Users className="h-3.5 w-3.5" />}
                  highlight={isFull && !isEnded}
                  muted={isEnded}
                />
                <HeroStat label="شروع" value={timeFa(startTimeIso)} muted={isEnded} />
                <HeroStat label="پایان" value={timeFa(endTimeIso)} muted={isEnded} />
              </div>

              {/* full date, subtle */}
              {startDateTime && (
                <div className="mt-2.5 text-micro text-white/45">{startDateTime}</div>
              )}

              {isMember && (
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-micro font-semibold text-white/90">
                  {isHost && <Crown className="h-3 w-3 text-accent" />}
                  {isHost ? "میزبان" : "عضو"}
                </span>
              )}
            </div>
          </motion.div>
        </div>

        {/* ---------------- Continuous editorial body ---------------- */}
        <div className="px-5 pb-24 pt-4">
          {/* host trust band */}
        {hostMember && (
          <HostCredibilityCard
            memberId={hostMember.memberId}
            name={hostMember.name}
            avatarUrl={hostMember.avatarUrl}
          />
        )}

        {/* about */}
        {description && (
          <>
            <Divider />
            <Eyebrow>دربارهٔ رویداد</Eyebrow>
            <p className="text-body leading-relaxed text-content/90">{description}</p>
          </>
        )}

        {/* location */}
        <Divider />
        <Eyebrow>مکان</Eyebrow>
        <button
          type="button"
          onClick={openInGoogleMaps}
          className="block w-full overflow-hidden rounded-[var(--radius-lg)] border border-line bg-haze"
        >
          <div className="relative h-44 w-full">
            <iframe
              title="activity-location-map"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                latitude != null && longitude != null
                  ? `${latitude},${longitude}`
                  : locationName
              )}&z=15&output=embed`}
              className="h-full w-full"
              loading="lazy"
            />
          </div>
          <div className="flex items-center justify-center gap-1.5 py-2.5 text-label font-semibold text-content">
            <MapPin className="h-3.5 w-3.5 text-location" />
            نمایش در نقشه
          </div>
        </button>

        {/* who's going */}
        <Divider />
        <div className="mb-3 flex items-center justify-between gap-2">
          <Eyebrow className="mb-0">چه کسانی می‌آیند</Eyebrow>
          {isHost && rosterMembers.length > 0 && (
            <Button
              size="sm"
              variant="bordered"
              className={`rounded-full border-line text-label ${
                removeMode ? "border-danger/40 text-danger" : "text-content-muted"
              }`}
              onPress={() => setRemoveMode((v) => !v)}
            >
              {removeMode ? "پایان مدیریت" : "مدیریت اعضا"}
            </Button>
          )}
        </div>

        {!removeMode ? (
          <AttendeeRoster
            members={rosterMembers.map((m) => ({
              memberId: m.memberId,
              name: m.name,
              avatarUrl: m.avatarUrl,
            }))}
          />
        ) : rosterMembers.length === 0 ? (
          <RehashText className="text-caption text-content-muted">
            کسی برای مدیریت وجود ندارد.
          </RehashText>
        ) : (
          <div className="space-y-2">
            {rosterMembers.map((member) => (
              <div
                key={member.memberId}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] bg-haze px-3 py-2"
              >
                <Link
                  href={`/profile/${member.memberId}`}
                  className="flex min-w-0 items-center gap-2 text-content"
                >
                  <span className="truncate text-body">{member.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemoveMember(member.memberId)}
                  disabled={removingMemberId === member.memberId}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger disabled:opacity-50"
                  aria-label="حذف عضو"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {isHost && (
          <div className="mt-3">
            <Button
              size="sm"
              variant="light"
              className="text-label text-content-muted"
              startContent={<Users className="h-4 w-4" />}
              onPress={() => setRemovedListOpen((v) => !v)}
            >
              اعضای حذف‌شده ({fa(localRemovedMembers.length)})
            </Button>
            {removedListOpen && (
              <div className="mt-2 space-y-2 rounded-[var(--radius-md)] bg-haze p-3">
                {localRemovedMembers.length === 0 ? (
                  <RehashText className="text-caption text-content-muted">
                    کسی در لیست حذف‌شده‌ها نیست.
                  </RehashText>
                ) : (
                  localRemovedMembers.map((m) => (
                    <div
                      key={m.memberId}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-surface px-3 py-2"
                    >
                      <span className="truncate text-caption text-content">{m.name}</span>
                      <Button
                        size="sm"
                        variant="flat"
                        className="shrink-0 rounded-full text-micro"
                        isDisabled={allowingMemberId === m.memberId}
                        onPress={() => handleAllowRejoin(m.memberId)}
                      >
                        اجازه بازگشت
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* reviews */}
        <Divider />
        <div className="mb-3 flex items-center justify-between gap-2">
          <Eyebrow className="mb-0">نظرها</Eyebrow>
          {reviews.length > 0 && (
            <StarRating value={avgRating} count={reviews.length} size="sm" showValue />
          )}
        </div>

        {!isEnded ? (
          <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-haze px-4 py-4 text-caption text-content-muted">
            <Star className="h-4 w-4 shrink-0 text-content-muted" />
            نظرها پس از پایان رویداد نمایش داده می‌شوند.
          </div>
        ) : (
          <>
            {/* own-review action */}
            {canReview && !writeMode && (
              <button
                type="button"
                onClick={openWrite}
                className="mb-3 w-full rounded-[var(--radius-md)] border border-dashed border-accent/50 bg-accent/5 py-2.5 text-label font-semibold text-content"
              >
                {myReview ? "ویرایش نظر شما" : "نوشتن نظر"}
              </button>
            )}

            {writeMode && (
              <div className="mb-3 rounded-[var(--radius-md)] bg-haze p-3">
                <div className="flex justify-center py-1">
                  <RatingInput value={draftRating} onChange={setDraftRating} />
                </div>
                <textarea
                  value={draftComment}
                  onChange={(e) => setDraftComment(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="تجربه‌ات از این رویداد چطور بود؟"
                  className="mt-2 w-full resize-none rounded-[var(--radius-sm)] bg-surface px-3 py-2 text-body text-content outline-none ring-1 ring-line focus:ring-2 focus:ring-[var(--ring)]"
                />
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="light" className="text-content" onPress={() => setWriteMode(false)}>
                    انصراف
                  </Button>
                  <Button
                    size="sm"
                    color="primary"
                    className="flex-1"
                    isLoading={submittingReview}
                    onPress={submitReview}
                  >
                    ثبت نظر
                  </Button>
                </div>
              </div>
            )}

            {reviews.length === 0 ? (
              <RehashText className="text-caption text-content-muted">
                هنوز نظری ثبت نشده است.
              </RehashText>
            ) : (
              <div className="space-y-2">
                {reviews.map((r) => (
                  <ReviewCard
                    key={r.id}
                    name={r.isMine ? `${r.name} (شما)` : r.name}
                    avatarUrl={r.avatarUrl}
                    rating={r.rating}
                    comment={r.comment}
                    dateLabel={r.dateLabel}
                    onDelete={r.isMine ? () => setDeleteReviewOpen(true) : undefined}
                    deleting={r.isMine && deletingReview}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* host danger zone */}
        {isHost && (canEnd || canHostDeleteBeforeStart) && (
          <div className="mt-6 flex flex-wrap gap-2">
            {canEnd && (
              <Button
                variant="bordered"
                className="flex-1 rounded-full border-warning/40 text-warning"
                startContent={<CalendarOff className="h-4 w-4" />}
                onPress={() => setEndOpen(true)}
              >
                پایان رویداد
              </Button>
            )}
            {canHostDeleteBeforeStart && (
              <Button
                variant="bordered"
                className="flex-1 rounded-full border-danger/40 text-danger"
                startContent={<Trash2 className="h-4 w-4" />}
                onPress={() => setDeleteOpen(true)}
              >
                حذف رویداد
              </Button>
            )}
          </div>
        )}
        </div>
      </div>

      {/* ---------------- Floating action bar (state-driven) ---------------- */}
      <div className="pointer-events-none px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-[var(--radius-xl)] border border-line bg-elevated/95 px-3 py-2.5 shadow-elev-3 backdrop-blur">
          {isHost && !isEnded && (
            <Button
              isIconOnly
              variant="bordered"
              className="h-12 w-12 shrink-0 rounded-[var(--radius-lg)] border-accent text-content"
              aria-label="ویرایش رویداد"
              onPress={() => id && router.push(`/events/${id}/edit`)}
            >
              <Pencil className="h-5 w-5" />
            </Button>
          )}

          {isMember && !isHost && !isEnded && (
            <Button
              variant="bordered"
              className="h-12 shrink-0 rounded-[var(--radius-lg)] border-danger/40 px-5 text-danger"
              isDisabled={isJoining}
              onPress={handleLeaveEvent}
            >
              ترک
            </Button>
          )}

          {isMember ? (
            <Link href={`/events/${id}/chat`} className="flex-1">
              <RehashButton
                text="ورود به چت"
                customColor="green"
                customSize="medium"
                isFullWidth
                startContent={<MessageCircle className="h-5 w-5" />}
              />
            </Link>
          ) : isUpcoming ? (
            <div className="flex-1">
              <RehashButton
                text={isFull ? "ظرفیت تکمیل شده" : "پیوستن به رویداد"}
                customColor="green"
                customSize="medium"
                isFullWidth
                disabled={isFull}
                isLoading={isJoining}
                onClick={handleJoinClick}
              />
            </div>
          ) : (
            <div className="flex-1">
              <div className="flex h-12 items-center justify-center rounded-[var(--radius-lg)] bg-content/10 text-label font-semibold text-content-muted">
                {isEnded ? "رویداد پایان یافته" : "رویداد آغاز شده"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* confirms */}
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDeleteEvent}
        isLoading={isJoining}
        title="حذف رویداد"
        description="آیا مطمئن هستید؟ این عملیات قابل بازگشت نیست."
        confirmLabel="تایید حذف"
      />
      <ConfirmDialog
        isOpen={endOpen}
        onClose={() => setEndOpen(false)}
        onConfirm={confirmEndEvent}
        isLoading={isJoining}
        tone="primary"
        title="پایان رویداد"
        description="رویداد پایان‌یافته علامت می‌خورد؛ دیگر کسی نمی‌تواند بپیوندد یا خارج شود و نظرها باز می‌شوند."
        confirmLabel="پایان بده"
      />
      <ConfirmDialog
        isOpen={deleteReviewOpen}
        onClose={() => setDeleteReviewOpen(false)}
        onConfirm={confirmDeleteReview}
        isLoading={deletingReview}
        title="حذف نظر"
        description="نظر شما برای این رویداد حذف می‌شود. می‌توانید بعداً دوباره نظر ثبت کنید."
        confirmLabel="حذف نظر"
      />
    </div>
  );
}

/* ---------- small presentational helpers ---------- */

// One glass info tile in the hero (capacity / start / end).
function HeroStat({
  label,
  value,
  icon,
  highlight = false,
  muted = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  highlight?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center gap-1 rounded-[var(--radius-md)] border px-2 py-2.5 ${
        highlight ? "border-white/25 bg-white/[0.16]" : "border-white/10 bg-white/[0.07]"
      } ${muted ? "opacity-70" : ""}`}
    >
      <span className="inline-flex items-center gap-1 text-micro font-medium text-white/55">
        {icon}
        {label}
      </span>
      <span className="text-subhead font-bold tabular-nums text-white">{value}</span>
    </div>
  );
}

function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mb-3 text-micro font-semibold uppercase tracking-wider text-content-muted ${className}`}>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="my-5 h-px w-full bg-line" />;
}
