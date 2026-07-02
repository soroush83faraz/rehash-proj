// src/components/ui/cards/EventDetailsCard.tsx — redesigned (Living-Pin hero + reviews)
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@heroui/react";
import {
  Clock,
  Users,
  MapPin,
  Crown,
  Trash2,
  Pencil,
  MessageCircle,
  CalendarOff,
  X,
  UserMinus,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";
import { apiFetch } from "@/lib/api";
import { ActivityIcon } from "../icons/Icons";
import { ActivityId } from "@/data/activities";
import { EventActivityApi } from "@/lib/api/events";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";

import LivingPin from "@/components/ui/brand/LivingPin";
import AvatarStack from "@/components/ui/media/AvatarStack";
import StarRating from "@/components/ui/feedback/StarRating";
import RatingInput from "@/components/ui/forms/RatingInput";
import ReviewCard from "@/components/ui/cards/ReviewCard";
import ConfirmDialog from "@/components/ui/feedback/ConfirmDialog";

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
};

const fa = (n: number) => n.toLocaleString("fa-IR");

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

// defensively normalize an unknown review payload into our shape
function normalizeReview(r: any, i: number): ReviewItem {
  const profile = r?.user?.profile ?? r?.profile ?? r?.author ?? {};
  const name =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ").trim() ||
    r?.name ||
    r?.nickname ||
    "کاربر";
  return {
    id: String(r?.id ?? i),
    name,
    avatarUrl: profile?.avatarUrl ?? r?.avatarUrl,
    rating: Number(r?.rating ?? 0),
    comment: r?.description ?? r?.comment ?? "",
    dateLabel: formatJalali(r?.createdAt),
  };
}

export default function EventDetailsCard({
  id,
  name,
  description,
  activity,
  startDateTime,
  startTimeIso,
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
  const [ended, setEnded] = useState(false);

  // reviews
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [writeMode, setWriteMode] = useState(false);
  const [draftRating, setDraftRating] = useState(0);
  const [draftComment, setDraftComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setLocalMembers(members);
    setLocalRemovedMembers(removedMembers);
    setLocalMembersCount(membersCount);
    setIsMember(initialIsMember);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // fetch reviews (fail-safe: hidden if endpoint/shape unavailable)
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await apiFetch(`/events/${id}/reviews`);
        if (!res.ok) return;
        const json = await res.json();
        const arr = Array.isArray(json)
          ? json
          : json?.reviews ?? json?.data ?? [];
        if (alive && Array.isArray(arr)) setReviews(arr.map(normalizeReview));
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

  const startMs = useMemo(() => {
    const raw = startTimeIso ?? startDateTime;
    const d = raw ? new Date(raw) : null;
    return d && !Number.isNaN(d.getTime()) ? d.getTime() : null;
  }, [startTimeIso, startDateTime]);

  const hasStarted = startMs != null && Date.now() >= startMs;
  const canHostDeleteBeforeStart = isHost && startMs != null && Date.now() < startMs;
  const canEnd = isHost && hasStarted && !ended;
  const canReview = isMember && hasStarted;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length
      : 0;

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
    if (isMember || isJoining) return;
    if (isFull) {
      showRehashToast({ message: "ظرفیت این فعالیت تکمیل شده است.", type: "warning" });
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
        showRehashToast({ message: "با موفقیت به فعالیت پیوستید.", type: "success" });
        return;
      }
      if (res.status === 409) {
        showRehashToast({ message: "ظرفیت این فعالیت تکمیل شده است.", type: "warning" });
        return;
      }
      showRehashToast({ message: "خطایی در پیوستن به فعالیت رخ داد.", type: "error" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleLeaveEvent() {
    if (!isMember || isHost || isJoining) return;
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
      setEnded(true);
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

  async function submitReview() {
    if (draftRating < 1) {
      showRehashToast({ message: "لطفاً امتیاز را انتخاب کنید.", type: "warning" });
      return;
    }
    try {
      setSubmittingReview(true);
      const res = await apiFetch(`/events/${id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating: draftRating, description: draftComment.trim() }),
      });
      if (!res.ok) {
        showRehashToast({ message: "ثبت نظر انجام نشد.", type: "error" });
        return;
      }
      showRehashToast({ message: "نظر شما ثبت شد. ممنون!", type: "success" });
      setWriteMode(false);
      setDraftRating(0);
      setDraftComment("");
      // refetch
      try {
        const r = await apiFetch(`/events/${id}/reviews`);
        if (r.ok) {
          const json = await r.json();
          const arr = Array.isArray(json) ? json : json?.reviews ?? json?.data ?? [];
          if (Array.isArray(arr)) setReviews(arr.map(normalizeReview));
        }
      } catch {
        /* ignore */
      }
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setSubmittingReview(false);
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

  return (
    <div className="flex h-full w-full flex-col overflow-x-hidden bg-canvas" dir="rtl">
      {/* ---------------- Living-Pin hero ---------------- */}
      <header
        className="relative overflow-hidden rounded-b-[var(--radius-xl)] pb-6 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <RehashAppBar
          variant="glass"
          backHref="/"
          right={
            ended ? (
              <span className="rounded-full bg-white/15 px-3 py-1 text-micro font-semibold text-white">
                پایان‌یافته
              </span>
            ) : undefined
          }
        />

        <div className="mt-1 flex flex-col items-center px-4 text-center">
          <LivingPin size={58} fill={fillFraction} live={hasStarted && !ended} groundRing>
            <ActivityIcon type={activity.id} className="h-6 w-6" />
          </LivingPin>

          <h1 className="mt-2 font-display text-heading font-extrabold text-white">
            {name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-white/12 px-3 py-1 text-micro font-medium text-white/90">
              {activity.name}
            </span>
            {isMember && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-3 py-1 text-micro font-semibold text-white ring-1 ring-accent/40">
                {isHost && <Crown className="h-3 w-3 text-accent" />}
                {isHost ? "میزبان" : "عضو"}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* ---------------- Scrollable content ---------------- */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-4 pt-4">
        {/* quick facts */}
        <div className="grid grid-cols-2 gap-3">
          <Fact
            icon={<Clock className="h-5 w-5 text-accent" />}
            label="زمان شروع"
            value={startDateTime}
          />
          <Fact
            icon={<Users className="h-5 w-5 text-accent" />}
            label="ظرفیت"
            value={`${fa(localMembersCount)} / ${fa(capacity)}`}
            badge={isFull ? "تکمیل" : undefined}
          />
        </div>

        {/* description */}
        {description && (
          <Section title="توضیحات">
            <p className="text-body leading-relaxed text-content/90">{description}</p>
          </Section>
        )}

        {/* location */}
        <Section
          title="مکان فعالیت"
          icon={<MapPin className="h-4 w-4 text-location" />}
        >
          <button
            type="button"
            onClick={openInGoogleMaps}
            className="block w-full overflow-hidden rounded-[var(--radius-md)] border border-line bg-haze"
          >
            <div className="relative h-40 w-full">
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
        </Section>

        {/* members */}
        <Section
          title="اعضای فعالیت"
          icon={<Users className="h-4 w-4 text-content-muted" />}
          action={
            isHost ? (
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
            ) : undefined
          }
        >
          {localMembers.length === 0 ? (
            <RehashText className="text-caption text-content-muted">
              هنوز عضوی ثبت نشده است.
            </RehashText>
          ) : !removeMode ? (
            <div className="flex items-center gap-3">
              <AvatarStack
                members={localMembers.map((m) => ({
                  id: m.memberId,
                  name: m.name,
                  src: m.avatarUrl,
                }))}
                max={6}
              />
              <span className="text-caption text-content-muted">
                {fa(localMembersCount)} نفر
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              {localMembers.map((member) => {
                const isHostMember = member.role === "HOST";
                return (
                  <div
                    key={member.memberId}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] bg-haze px-3 py-2"
                  >
                    <Link
                      href={`/profile/${member.userId}`}
                      className="flex min-w-0 items-center gap-2 text-content"
                    >
                      <span className="truncate text-body">{member.name}</span>
                      {isHostMember && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-micro font-semibold text-content ring-1 ring-accent/30">
                          <Crown className="h-3 w-3 text-accent" />
                          میزبان
                        </span>
                      )}
                    </Link>
                    {!isHostMember && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.memberId)}
                        disabled={removingMemberId === member.memberId}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger disabled:opacity-50"
                        aria-label="حذف عضو"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isHost && (
            <div className="mt-3">
              <Button
                size="sm"
                variant="light"
                className="text-label text-content-muted"
                startContent={<UserMinus className="h-4 w-4" />}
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
                        <span className="truncate text-caption text-content">
                          {m.name}
                        </span>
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
        </Section>

        {/* reviews */}
        <Section
          title="نظرها و امتیازها"
          icon={<Star className="h-4 w-4 text-accent" />}
          action={
            reviews.length > 0 ? (
              <StarRating value={avgRating} count={reviews.length} size="sm" showValue />
            ) : undefined
          }
        >
          {canReview && !writeMode && (
            <button
              type="button"
              onClick={() => setWriteMode(true)}
              className="mb-3 w-full rounded-[var(--radius-md)] border border-dashed border-accent/50 bg-accent/5 py-2.5 text-label font-semibold text-content"
            >
              نوشتن نظر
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
                <Button
                  size="sm"
                  variant="light"
                  className="text-content"
                  onPress={() => setWriteMode(false)}
                >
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
              {hasStarted ? "هنوز نظری ثبت نشده است." : "پس از برگزاری، نظرها اینجا نمایش داده می‌شوند."}
            </RehashText>
          ) : (
            <div className="space-y-2">
              {reviews.map((r) => (
                <ReviewCard
                  key={r.id}
                  name={r.name}
                  avatarUrl={r.avatarUrl}
                  rating={r.rating}
                  comment={r.comment}
                  dateLabel={r.dateLabel}
                />
              ))}
            </div>
          )}
        </Section>

        {/* host danger zone */}
        {isHost && (canEnd || canHostDeleteBeforeStart) && (
          <div className="mt-4 flex flex-wrap gap-2">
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

        <div className="h-4" />
      </div>

      {/* ---------------- Bottom action bar ---------------- */}
      <div className="sticky bottom-0 border-t border-line bg-elevated px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-elev-3">
        <div className="flex gap-2">
          {isHost && (
            <Button
              isIconOnly
              variant="bordered"
              className="h-12 w-12 shrink-0 rounded-full border-accent text-content"
              aria-label="ویرایش رویداد"
              onPress={() => id && router.push(`/events/${id}/edit`)}
            >
              <Pencil className="h-5 w-5" />
            </Button>
          )}

          {isMember && !isHost && (
            <Button
              variant="bordered"
              className="h-12 shrink-0 rounded-full border-danger/40 px-5 text-danger"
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
          ) : (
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
        description="رویداد پایان‌یافته علامت می‌خورد و دیگر کسی نمی‌تواند به آن بپیوندد."
        confirmLabel="پایان بده"
      />
    </div>
  );
}

/* ---------- small presentational helpers ---------- */

function Fact({
  icon,
  label,
  value,
  badge,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  badge?: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] bg-surface p-3 shadow-elev-1">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-brand">
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-micro text-content-muted">{label}</div>
          <div className="truncate text-label font-semibold text-content">{value}</div>
        </div>
      </div>
      {badge && (
        <span className="mt-2 inline-block rounded-full bg-warning/15 px-2 py-0.5 text-micro font-semibold text-warning">
          {badge}
        </span>
      )}
    </div>
  );
}

function Section({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="font-display text-subhead font-bold text-content">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
