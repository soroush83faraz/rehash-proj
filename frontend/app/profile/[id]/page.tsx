// src/app/profile/[id]/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

/**
 * ✅ Assumption (as you requested):
 * Backend has an endpoint like events/[id], so we use:
 *   GET /profile/:id
 *
 * If your backend chooses a different path later (e.g. /users/:id/profile),
 * just change PROFILE_ENDPOINT below.
 */

type ProfileDetailsApi = {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string | null;
  avatarUrl: string | null;
  gender: "MALE" | "FEMALE" | "UNSPECIFIED" | null;
  birthdate: string | null; // e.g. "2000-10-10"
  createdAt?: string | null; // optional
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
};

const PROFILE_ENDPOINT = (id: string) => `/profile/${id}`;

function mapGenderToFa(g: ProfileDetailsApi["gender"]) {
  if (g === "MALE") return "مرد";
  if (g === "FEMALE") return "زن";
  if (g === "UNSPECIFIED") return "ترجیح می‌دهم نگویم";
  return "نامشخص";
}

function toViewModel(api: ProfileDetailsApi): ProfileDetailsViewModel {
  const fullName = `${api.firstName ?? ""} ${api.lastName ?? ""}`.trim() || "کاربر";
  const nickname = api.nickname?.trim() || "ثبت نشده";
  const genderLabel = mapGenderToFa(api.gender);

  const birthdateLabel = api.birthdate ? api.birthdate : "ثبت نشده";
  const createdAtLabel = api.createdAt ? api.createdAt : null;

  const initialSrc = (api.nickname?.trim() || api.firstName?.trim() || fullName.trim() || "U")
    .charAt(0)
    .toUpperCase();

  return {
    id: api.id,
    fullName,
    nickname,
    avatarUrl: api.avatarUrl ?? null,
    genderLabel,
    birthdateLabel,
    createdAtLabel,
    initial: initialSrc,
  };
}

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

        <div className="rounded-3xl border border-gray-100 bg-white shadow-sm p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-2xl p-3 space-y-2">
              <div className="h-3 w-10 bg-gray-200 rounded" />
              <div className="h-4 w-16 bg-gray-200 rounded" />
            </div>
            <div className="bg-gray-50 rounded-2xl p-3 space-y-2">
              <div className="h-3 w-14 bg-gray-200 rounded" />
              <div className="h-4 w-24 bg-gray-200 rounded" />
            </div>
            <div className="bg-gray-50 rounded-2xl p-3 col-span-2 space-y-2">
              <div className="h-3 w-16 bg-gray-200 rounded" />
              <div className="h-4 w-full bg-gray-200 rounded" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-gray-100 bg-white shadow-sm p-4 space-y-3">
          <div className="h-4 w-20 bg-gray-200 rounded" />
          <div className="h-3 w-3/4 bg-gray-200 rounded" />
          <div className="flex gap-2">
            <div className="h-12 flex-1 bg-gray-200 rounded-2xl" />
            <div className="h-12 flex-1 bg-gray-200 rounded-2xl" />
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
        {/* Header */}
        <div className="rounded-3xl overflow-hidden border border-gray-100 bg-white shadow-sm">
          <div className="h-20 bg-gradient-to-b from-[#071D1D]/5 to-white" />

          <div className="px-4 pb-5 -mt-10">
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-full bg-gray-100 overflow-hidden border-4 border-white shadow-sm flex items-center justify-center">
                {vm.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={vm.avatarUrl}
                    alt={vm.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[#071D1D] font-extrabold text-xl">
                    {vm.initial}
                  </span>
                )}
              </div>

              <div className="flex-1">
                <RehashText className="text-[18px] font-extrabold text-[#071D1D] leading-tight">
                  {vm.fullName}
                </RehashText>

                <RehashText className="text-xs text-gray-500 mt-1">
                  نام مستعار: {vm.nickname}
                </RehashText>

                {vm.createdAtLabel && (
                  <RehashText className="text-[11px] text-gray-400 mt-2">
                    تاریخ عضویت: {vm.createdAtLabel}
                  </RehashText>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info */}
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

            <div className="bg-gray-50 rounded-2xl p-3 col-span-2">
              <p className="text-xs text-gray-500 mb-1">شناسه کاربر</p>
              <p className="font-mono text-[12px] text-[#071D1D] break-all">
                {vm.id}
              </p>
            </div>
          </div>
        </div>

        {/* Actions (optional UI) */}
        <div className="rounded-3xl border border-gray-100 bg-white shadow-sm p-4">
          <p className="text-sm font-extrabold text-[#071D1D]">اقدامات</p>
          <p className="text-xs text-gray-500 mt-1">
            (در صورت نیاز می‌تونی اینجا «دعوت به فعالیت» یا «ارسال پیام» رو وصل کنی.)
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="flex-1 py-3 rounded-2xl bg-[#40CF11] text-white text-sm font-extrabold hover:bg-[#2F7021] transition-colors shadow-sm"
            >
              دعوت به فعالیت
            </button>
            <button
              type="button"
              className="flex-1 py-3 rounded-2xl border border-gray-200 text-sm font-extrabold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              پیام
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfileDetailsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;

  const id =
    typeof rawId === "string"
      ? rawId
      : Array.isArray(rawId)
      ? rawId[0]
      : undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vm, setVm] = useState<ProfileDetailsViewModel | null>(null);

  // helpful for rendering logic
  const ready = useMemo(() => Boolean(id && !loading && !error && vm), [id, loading, error, vm]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        setVm(null);

        if (!id) throw new Error("Invalid user ID");
        const res = await apiFetch(PROFILE_ENDPOINT(id));

        if (!res.ok) {
          if (res.status === 404) {
            if (!cancelled) setError("این کاربر یافت نشد.");
          } else if (res.status === 401) {
            if (!cancelled) setError("برای مشاهده پروفایل باید وارد شوید.");
          } else {
            if (!cancelled) setError("خطایی در دریافت اطلاعات پروفایل رخ داد.");
          }
          return;
        }

        const data = (await res.json()) as ProfileDetailsApi;

        // Minimal validation (avoid crashing if backend returns partial data)
        const normalized: ProfileDetailsApi = {
          id: data.id ?? id,
          firstName: data.firstName ?? "",
          lastName: data.lastName ?? "",
          nickname: data.nickname ?? null,
          avatarUrl: data.avatarUrl ?? null,
          gender: data.gender ?? null,
          birthdate: data.birthdate ?? null,
          createdAt: "createdAt" in data ? (data.createdAt ?? null) : null,
        };

        const mapped = toViewModel(normalized);

        if (!cancelled) setVm(mapped);
      } catch {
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
      {/* 🔙 Fixed back link (matches your events page pattern) */}
      <div className="fixed top-4 right-4 z-50">
        <RehashBackLink href="/map" />
      </div>

      <div className="h-full">{ready && <ProfileDetailsCard vm={vm} />}</div>
    </div>
  );
}
