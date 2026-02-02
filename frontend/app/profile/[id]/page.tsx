"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityId } from "@/data/activities";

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
  createdAtLabel: string | null;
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
  const createdAtLabel = api.createdAt
    ? new Date(api.createdAt).toLocaleDateString("fa-IR")
    : null;
  const initialSrc = (api.nickname?.trim() || api.firstName?.trim() || fullName.trim() || "U").charAt(0).toUpperCase();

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
    createdAtLabel,
    initial: initialSrc,
    favoriteActivities,
  };
}

/* =======================================================
   UI COMPONENTS
======================================================= */

function ProfileSkeleton() {
  return (
    <div dir="rtl" className="h-full w-full bg-gray-50">
      <div className="mx-auto max-w-md px-4 pt-20 pb-8 space-y-4 animate-pulse">
        <div className="rounded-3xl overflow-hidden border border-gray-100 bg-white shadow-sm">
          <div className="h-20 bg-gray-100" />
          <div className="px-4 pb-5 -mt-10">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gray-200 border-4 border-white" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 bg-gray-200 rounded" />
                <div className="h-3 w-1/2 bg-gray-200 rounded" />
                <div className="h-3 w-1/3 bg-gray-200 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-white px-6">
      <RehashText className="text-sm text-gray-500 text-center leading-relaxed">
        {message}
      </RehashText>
    </div>
  );
}

function ProfileDetailsCard({ vm }: { vm: ProfileDetailsViewModel }) {
  return (
    <div dir="rtl" className="h-full w-full bg-gray-50">
      <div className="mx-auto max-w-md px-4 pt-20 pb-8 space-y-4">
        {/* HEADER */}
        <div className="rounded-3xl overflow-hidden border border-gray-100 bg-white shadow-sm">
          <div className="h-20 bg-gradient-to-b from-[#071D1D]/5 to-white" />
          <div className="px-4 pb-5 -mt-10">
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-full bg-gray-100 overflow-hidden border-4 border-white shadow-sm flex items-center justify-center">
                {vm.avatarUrl ? (
                  <img src={vm.avatarUrl} alt={vm.fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[#071D1D] font-extrabold text-xl">{vm.initial}</span>
                )}
              </div>
              <div className="flex-1">
                <RehashText className="text-[18px] font-extrabold text-[#071D1D] leading-tight">{vm.fullName}</RehashText>
                <RehashText className="text-xs text-gray-500 mt-1">نام مستعار: {vm.nickname}</RehashText>
                {vm.createdAtLabel && (
                  <RehashText className="text-[11px] text-gray-400 mt-2">تاریخ عضویت: {vm.createdAtLabel}</RehashText>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* INFO */}
        <div className="rounded-3xl border border-gray-100 bg-white shadow-sm p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-gray-50 rounded-2xl p-3">
              <p className="text-xs text-gray-500 mb-1">جنسیت</p>
              <p className="font-extrabold text-[#071D1D]">{vm.genderLabel}</p>
            </div>
            <div className="bg-gray-50 rounded-2xl p-3">
              <p className="text-xs text-gray-500 mb-1">تاریخ تولد</p>
              <p className="font-extrabold text-[#071D1D]">{vm.birthdateLabel}</p>
            </div>
          </div>
        </div>

        {/* FAVORITE ACTIVITIES */}
        <div className="rounded-3xl border border-gray-100 bg-white shadow-sm p-4 space-y-3">
          <p className="text-sm font-extrabold text-[#071D1D]">فعالیت‌های موردعلاقه</p>

          {vm.favoriteActivities.length === 0 ? (
            <p className="text-xs text-gray-500">هنوز فعالیتی ثبت نشده است.</p>
          ) : (
            <div className="space-y-2">
              {vm.favoriteActivities.map((activity) => {
                const activityType = getActivityTypeFromName(activity.name);
                
                return (
                  <div key={activity.id} className="flex items-center gap-3 bg-gray-50 rounded-2xl p-3">
                    <div className="w-12 h-12 rounded-xl bg-[#40CF11]/10 flex items-center justify-center">
                      <ActivityIcon 
                        type={activityType} 
                        className="w-6 h-6 text-[#40CF11]" 
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-extrabold text-[#071D1D] text-sm">{activity.name}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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

  const ready = useMemo(() => Boolean(id && !loading && !error && vm), [id, loading, error, vm]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        setVm(null);

        const res = await apiFetch(PROFILE_ENDPOINT(id!));
        const raw = await res.json();
        console.log("RAW PROFILE:", raw);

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

        const mapped = toViewModel(normalized);
        console.log("MAPPED VM:", mapped);

        if (!cancelled) setVm(mapped);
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

  if (!id) return <ErrorState message="شناسه کاربر نامعتبر است." />;
  if (loading) return <ProfileSkeleton />;
  if (error) return <ErrorState message={error} />;
  if (!vm) return <ErrorState message="اطلاعات پروفایل قابل نمایش نیست." />;

  return (
    <div className="relative h-screen w-screen">
      <div className="fixed top-4 right-4 z-50">
        <RehashBackLink href="/map" />
      </div>
      <div className="h-full">{ready && <ProfileDetailsCard vm={vm} />}</div>
    </div>
  );
}