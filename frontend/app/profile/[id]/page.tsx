"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityId } from "@/data/activities";

import ReputationRing from "@/components/profile/ReputationRing";
import CredibilityRibbon from "@/components/profile/CredibilityRibbon";
import StatTile from "@/components/profile/StatTile";
import ProfileSection from "@/components/profile/ProfileSection";
import HostReviews from "@/components/profile/HostReviews";
import HostEvents from "@/components/profile/HostEvents";
import type { HostSummary } from "@/lib/profileTypes";

/* =======================================================
   TYPES
======================================================= */

type FavoriteActivityApi = {
  id: string;
  name: string;
  showcaseImageUrl: string | null;
};

type ProfileDetailsApi = {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string | null;
  avatarUrl: string | null;
  gender: "MALE" | "FEMALE" | "UNSPECIFIED" | null;
  birthdate: string | null;
  createdAt?: string | null;
  favoriteActivities?: Record<string, FavoriteActivityApi[]> | null;
};

type FavoriteActivityVM = {
  id: string;
  name: string;
  showcaseImageUrl: string | null;
};

type ProfileDetailsViewModel = {
  id: string;
  fullName: string;
  nickname: string;
  avatarUrl: string | null;
  genderLabel: string;
  birthdateLabel: string;
  initial: string;
  favoriteActivities: FavoriteActivityVM[];
};

/* =======================================================
   HELPERS
======================================================= */

const PROFILE_ENDPOINT = (id: string) => `/profile/${id}`;

function mapGenderToFa(g: ProfileDetailsApi["gender"]) {
  if (g === "MALE") return "مرد";
  if (g === "FEMALE") return "زن";
  if (g === "UNSPECIFIED") return "ترجیح می‌دهم نگویم";
  return "نامشخص";
}

function getActivityTypeFromName(name: string): ActivityId {
  const lowerName = name.toLowerCase();

  // مپ کردن نام‌های فعالیت‌ها به type‌های موجود
  if (lowerName.includes("فوتبال")) return "football";
  if (lowerName.includes("فوتسال")) return "futsal";
  if (lowerName.includes("والیبال")) return "volleyball";
  if (lowerName.includes("بسکتبال")) return "basketball";
  if (lowerName.includes("بدمینتون")) return "badminton";
  if (lowerName.includes("تنیس")) return "tennis";
  if (lowerName.includes("پینگ پونگ") || lowerName.includes("پینگ‌پونگ")) return "pingpong";
  if (lowerName.includes("دویدن")) return "running";
  if (lowerName.includes("کوهنوردی") || lowerName.includes("هایکینگ")) return "hiking";
  if (lowerName.includes("دوچرخه سواری") || lowerName.includes("دوچرخه‌سواری")) return "cycling";
  if (lowerName.includes("شنا")) return "swimming";
  if (lowerName.includes("کراس فیت") || lowerName.includes("کراسفیت")) return "crossfit";
  if (lowerName.includes("ژیمناستیک")) return "gymnastics";
  if (lowerName.includes("کافه")) return "coffee";
  if (lowerName.includes("دوستانه")) return "friendly_gathering";
  if (lowerName.includes("سینما")) return "cinema";
  if (lowerName.includes("رستوران")) return "restaurant";
  if (lowerName.includes("مافیا")) return "mafia";
  if (lowerName.includes("پیکنیک")) return "picnic";
  if (lowerName.includes("غذا")) return "group_meal";
  if (lowerName.includes("مطالعه")) return "reading";
  if (lowerName.includes("مطالعه گروهی")) return "group_study";
  if (lowerName.includes("شطرنج")) return "chess";
  if (lowerName.includes("پازل")) return "puzzles";
  if (lowerName.includes("برنامه‌ریزی مطالعه") || lowerName.includes("برنامه ریزی مطالعه")) return "study_planning";
  if (lowerName.includes("بحث")) return "discussion";
  if (lowerName.includes("پیاده‌روی") || lowerName.includes("پیاده روی")) return "park_walk";
  if (lowerName.includes("قهوه")) return "coffee";
  if (lowerName.includes("گفتگو")) return "friendly_gathering";

  return "football"; // fallback
}

function toViewModel(api: ProfileDetailsApi): ProfileDetailsViewModel {
  const fullName = `${api.firstName ?? ""} ${api.lastName ?? ""}`.trim() || "کاربر";
  const nickname = api.nickname?.trim() || "ثبت نشده";
  const genderLabel = mapGenderToFa(api.gender);
  const birthdateLabel = api.birthdate
    ? new Date(api.birthdate).toLocaleDateString("fa-IR")
    : "ثبت نشده";
  const initialSrc = (api.nickname?.trim() || api.firstName?.trim() || fullName.trim() || "U")
    .charAt(0)
    .toUpperCase();

  // 🔹 ترکیب تمام فعالیت‌ها از دسته‌بندی‌ها
  const favoriteActivities: FavoriteActivityVM[] = [];
  if (api.favoriteActivities) {
    for (const category of Object.values(api.favoriteActivities)) {
      favoriteActivities.push(...category);
    }
  }

  return {
    id: api.id,
    fullName,
    nickname,
    avatarUrl: api.avatarUrl ?? null,
    genderLabel,
    birthdateLabel,
    initial: initialSrc,
    favoriteActivities,
  };
}

/* =======================================================
   UI
======================================================= */

function ProfileSkeleton() {
  return (
    <div dir="rtl" className="min-h-screen w-full bg-canvas">
      <div
        className="flex flex-col items-center rounded-b-[var(--radius-xl)] px-5 pb-6 pt-16 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <div className="h-24 w-24 animate-pulse rounded-full bg-white/15" />
        <div className="mt-3 h-5 w-40 animate-pulse rounded bg-white/15" />
        <div className="mt-2 h-3 w-28 animate-pulse rounded bg-white/10" />
      </div>
      <div className="mx-auto max-w-md space-y-4 px-4 pt-4">
        <div className="h-20 animate-pulse rounded-[var(--radius-xl)] bg-surface shadow-elev-1" />
        <div className="h-32 animate-pulse rounded-[var(--radius-xl)] bg-surface shadow-elev-1" />
        <div className="h-40 animate-pulse rounded-[var(--radius-xl)] bg-surface shadow-elev-1" />
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-label text-content-muted">{label}</span>
      <span className="text-subhead font-medium text-content">{value || "—"}</span>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-canvas px-6">
      <RehashText className="text-center text-sm leading-relaxed text-content-muted">
        {message}
      </RehashText>
    </div>
  );
}

function ProfileView({
  vm,
  summary,
  memberId,
}: {
  vm: ProfileDetailsViewModel;
  summary: HostSummary | null;
  memberId: string;
}) {
  const base = `/profile/${memberId}`;
  return (
    <div dir="rtl" className="min-h-dvh w-full bg-canvas pb-10">
      {/* twilight hero — trust up top */}
      <header
        className="relative overflow-hidden rounded-b-[var(--radius-xl)] pb-6 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <RehashAppBar variant="glass" title="پروفایل" backHref="/map" />
        <div className="mt-1 flex flex-col items-center px-5 text-center">
          <ReputationRing
            rating={summary?.rating?.average ?? null}
            avatarUrl={vm.avatarUrl}
            initial={vm.initial}
          />
          <h1 className="mt-3 font-display text-title font-extrabold text-white">{vm.fullName}</h1>
          {vm.nickname && vm.nickname !== "ثبت نشده" && (
            <p className="mt-0.5 text-caption text-white/60">@{vm.nickname}</p>
          )}
          <CredibilityRibbon summary={summary} />
        </div>
      </header>

      {/* body */}
      <div className="mx-auto mt-4 max-w-md space-y-5 px-4">
        {/* trust stats */}
        {summary && (summary.eventsHosted > 0 || summary.reach.people > 0) && (
          <div className="grid grid-cols-3 gap-2.5">
            <StatTile value={summary.eventsCompleted} label="برگزارشده" />
            <StatTile value={summary.reach.people} label="نفر" hint="در رویدادها" />
            <StatTile
              value={summary.reach.repeat}
              label="بازگشتی"
              hint="دوباره آمده‌اند"
            />
          </div>
        )}

        {/* reviews received */}
        <HostReviews base={base} rating={summary?.rating ?? null} />

        {/* what they host */}
        <HostEvents base={base} />

        {/* identity */}
        <ProfileSection title="مشخصات">
          <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1">
            <div className="divide-y divide-line">
              <InfoRow label="جنسیت" value={vm.genderLabel} />
              <InfoRow label="تاریخ تولد" value={vm.birthdateLabel} />
            </div>
          </div>
        </ProfileSection>

        {/* favorite activities */}
        <ProfileSection title="فعالیت‌های مورد علاقه">
          {vm.favoriteActivities.length === 0 ? (
            <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1">
              <div className="rounded-[var(--radius-md)] bg-haze px-4 py-4 text-body text-content-muted">
                هنوز فعالیت مورد علاقه‌ای ثبت نشده است.
              </div>
            </div>
          ) : (
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
              {vm.favoriteActivities.map((activity) => {
                const activityType = getActivityTypeFromName(activity.name);
                return (
                  <div key={activity.id} className="w-24 shrink-0">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius-md)] bg-brand ring-1 ring-line">
                      {activity.showcaseImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activity.showcaseImageUrl}
                          alt={activity.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ActivityIcon type={activityType} className="h-6 w-6 text-accent" />
                        </div>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-center text-caption font-medium text-content">
                      {activity.name}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </ProfileSection>
      </div>
    </div>
  );
}

/* =======================================================
   PAGE
======================================================= */

export default function ProfileDetailsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const id = typeof rawId === "string" ? rawId : Array.isArray(rawId) ? rawId[0] : undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vm, setVm] = useState<ProfileDetailsViewModel | null>(null);
  const [summary, setSummary] = useState<HostSummary | null>(null);

  // Basic profile (required)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        setVm(null);

        const res = await apiFetch(PROFILE_ENDPOINT(id!));
        if (!res.ok) {
          if (!cancelled)
            setError(
              res.status === 404 ? "این کاربر یافت نشد." : "اطلاعات پروفایل در دسترس نیست."
            );
          return;
        }
        const raw = await res.json();

        const normalized: ProfileDetailsApi = {
          id: raw.id ?? id!,
          firstName: raw.firstName ?? "",
          lastName: raw.lastName ?? "",
          nickname: raw.nickname ?? null,
          avatarUrl: raw.avatarUrl ?? null,
          gender: raw.gender ?? null,
          birthdate: raw.birthdate ?? null,
          createdAt: raw.createdAt ?? null,
          favoriteActivities: raw.favoriteActivities ?? {},
        };

        if (!cancelled) setVm(toViewModel(normalized));
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("ارتباط با سرور برقرار نشد.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Host credibility summary (fail-safe — hero degrades gracefully if absent)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/profile/${id}/summary`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setSummary(data as HostSummary);
      } catch {
        /* leave summary null — ribbon/stats simply hide */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!id) return <ErrorState message="شناسه کاربر نامعتبر است." />;
  if (loading) return <ProfileSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!vm) return <ErrorState message="اطلاعات پروفایل قابل نمایش نیست." />;

  return <ProfileView vm={vm} summary={summary} memberId={id} />;
}
