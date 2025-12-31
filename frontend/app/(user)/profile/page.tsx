"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import GenderSelector from "./components/genderselector";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

import { DatePicker } from "@heroui/react";
import { I18nProvider } from "@react-aria/i18n";
import type { DateValue } from "@internationalized/date";

import { apiFetch } from "@/lib/api";

// ✅ Your custom bottomsheet + toast (adjust these import paths to wherever you placed them)
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

type Gender = "MALE" | "FEMALE" | "none";

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname: string;
  birthdate: string | null; // "2002-01-01T00:00:00.000Z"
  avatarUrl: string | null;
  gender: Gender;
  favoriteActivities: { id: string; name: string }[];
  // If your backend later adds createdAt/joinDate, we can render it; for now it stays "—"
  // createdAt?: string;
};

function calcAge(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age;
}

function toYMD(input: string | null | undefined) {
  if (!input) return "";
  const m = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
}

function formatJalaliDate(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Jalali (Persian calendar) + Farsi digits
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function fieldBox(label: string, value: string) {
  return (
    <div className="space-y-2">
      <div className="text-right text-sm font-semibold text-gray-800">
        {label}
      </div>
      <div className="rounded-2xl bg-gray-50 px-4 py-4 text-right text-sm text-gray-700 shadow-sm ring-1 ring-gray-100">
        {value || "—"}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileResponse | null>(null);

  // For datepicker changes: keep a separate string
  const [draftBirthdateRaw, setDraftBirthdateRaw] = useState<string>("");

  const [saving, setSaving] = useState(false);

  // Avatar UI state (preview only)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Bottomsheet state
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);

  const age = useMemo(() => calcAge(profile?.birthdate), [profile?.birthdate]);

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);

        const res = await apiFetch("/profile", { method: "GET" });

        if (!res.ok) {
          const t = await res.text().catch(() => "");
          throw new Error(t || "GET /profile failed");
        }

        const data: ProfileResponse = await res.json();
        setProfile(data);
      } catch {
        showRehashToast({
          type: "error",
          message: "خطا در دریافت اطلاعات پروفایل",
        });
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  const startEdit = () => {
    if (!profile) return;
    setDraft(structuredClone(profile));
    setDraftBirthdateRaw(toYMD(profile.birthdate));
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setDraft(null);
    setDraftBirthdateRaw("");
    setAvatarPreviewUrl(null);
    setIsAvatarSheetOpen(false);
  };

  const save = async () => {
    if (!draft) return;

    setSaving(true);

    try {
      // activityIds must be sent (required)
      const activityIds = (profile?.favoriteActivities ?? []).map((a) => a.id);

      // birthdate must be YYYY-MM-DD
      const birthdate = draftBirthdateRaw || toYMD(draft.birthdate);

      const body = {
        firstName: draft.firstName,
        lastName: draft.lastName,
        nickname: draft.nickname, // ✅ this is what backend uses
        gender: draft.gender,
        birthdate, // YYYY-MM-DD
        activityIds,
      };

      const res = await apiFetch("/profile", {
        method: "PUT",
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || "PUT /profile failed");
      }

      const updated: ProfileResponse = await res.json();
      setProfile(updated);

      setIsEditing(false);
      setDraft(null);
      setDraftBirthdateRaw("");
      setAvatarPreviewUrl(null);

      showRehashToast({
        type: "success",
        message: "تغییرات با موفقیت ذخیره شد.",
      });
    } catch {
      showRehashToast({
        type: "error",
        message: "ذخیره‌سازی انجام نشد. دوباره تلاش کنید.",
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc =
    avatarPreviewUrl ||
    profile?.avatarUrl ||
    "https://placehold.co/128x128/png?text=%20";

  const fullName = profile
    ? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim()
    : "";

  // ✅ Header text: nickname if exists, else fullname
  const headerTitle =
    (profile?.nickname ?? "").trim().length > 0 ? profile!.nickname : fullName;

  // ✅ Jalali birthdate display in read-only
  const birthdateDisplay = profile?.birthdate
    ? formatJalaliDate(profile.birthdate)
    : "ثبت نشده";

  // Membership date: your current API response does not include it
  // so we keep "—" exactly as you had it. If you add createdAt later,
  // you can replace with formatJalaliDate(profile.createdAt)
  const memberSinceDisplay = "—";

  const onPickAvatarFile = (file?: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAvatarPreviewUrl(url);
    showRehashToast({ type: "info", message: "تصویر انتخاب شد." });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-white">
      <div className="sticky top-1 z-10 bg-white">
        <RehashBackLink href="/map" className="justify-start px-4" />
        <div className="flex justify-center items-center text-base font-bold text-gray-900">
          پروفایل کاربر
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        {/* header card */}
        <div className="relative rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
          {!isEditing ? (
            <button
              onClick={startEdit}
              className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-700 ring-1 ring-gray-100 hover:bg-gray-100"
              aria-label="edit profile"
              type="button"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 20h9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : null}

          {/* Avatar (right) + text (left of avatar) */}
          <div className="flex items-center justify-start gap-3 pl-12">
            <div className="relative h-16 w-16 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt="avatar"
                className="h-full w-full object-cover"
              />

              {/* ✅ Edit avatar icon (only in edit mode) */}
              {isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsAvatarSheetOpen(true)}
                  className="absolute -bottom-1 -left-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm ring-1 ring-gray-200"
                  aria-label="change avatar"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 7h3l2-2h6l2 2h3v12H4V7Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </button>
              ) : null}
            </div>

            <div className="min-w-0 text-right">
              <div className="text-lg font-bold text-gray-900">
                {loading ? "..." : headerTitle || "—"}
              </div>
              <div className="mt-1 text-xs text-gray-500">
                تاریخ عضویت: {memberSinceDisplay}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {!isEditing ? (
            <>
              {fieldBox("نام", profile?.firstName ?? "—")}
              {fieldBox("نام خانوادگی", profile?.lastName ?? "—")}
              {fieldBox("نام مستعار", profile?.nickname ?? "—")}
              {/* ✅ Jalali (Shamsi) date */}
              {fieldBox("تاریخ تولد", birthdateDisplay)}
              {fieldBox(
                "جنسیت",
                profile?.gender === "MALE"
                  ? "مرد"
                  : profile?.gender === "FEMALE"
                  ? "زن"
                  : "ترجیح می‌دهم نگویم"
              )}
              {fieldBox("سن", age == null ? "—" : `${age}`)}

              {/* favorite activities + separate edit link */}
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-right text-sm font-bold text-gray-900">
                    فعالیت‌های مورد علاقه
                  </div>

                  <Link
                    href="/profile/activity"
                    className="inline-flex items-center gap-2 rounded-full bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 ring-1 ring-gray-100 hover:bg-gray-100"
                  >
                    ویرایش
                  </Link>
                </div>

                {profile?.favoriteActivities?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.favoriteActivities.map((a) => (
                      <span
                        key={a.id}
                        className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm"
                      >
                        {a.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-gray-50 px-4 py-4 text-sm text-gray-500 ring-1 ring-gray-100">
                    هنوز فعالیت مورد علاقه‌ای ثبت نشده است.
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* editable fields */}
              <div className="space-y-2">
                <div className="text-right text-sm font-semibold text-gray-800">
                  نام
                </div>
                <input
                  value={draft?.firstName ?? ""}
                  onChange={(e) =>
                    setDraft((p) =>
                      p ? { ...p, firstName: e.target.value } : p
                    )
                  }
                  className="w-full rounded-2xl bg-gray-50 px-4 py-4 text-right text-sm text-gray-800 shadow-sm ring-1 ring-gray-100 outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div className="space-y-2">
                <div className="text-right text-sm font-semibold text-gray-800">
                  نام خانوادگی
                </div>
                <input
                  value={draft?.lastName ?? ""}
                  onChange={(e) =>
                    setDraft((p) =>
                      p ? { ...p, lastName: e.target.value } : p
                    )
                  }
                  className="w-full rounded-2xl bg-gray-50 px-4 py-4 text-right text-sm text-gray-800 shadow-sm ring-1 ring-gray-100 outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div className="space-y-2">
                <div className="text-right text-sm font-semibold text-gray-800">
                  نام مستعار
                </div>
                <input
                  value={draft?.nickname ?? ""}
                  onChange={(e) =>
                    setDraft((p) =>
                      p ? { ...p, nickname: e.target.value } : p
                    )
                  }
                  className="w-full rounded-2xl bg-gray-50 px-4 py-4 text-right text-sm text-gray-800 shadow-sm ring-1 ring-gray-100 outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              {/* datepicker block */}
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <RehashLabel required={false}>تاریخ تولد (اختیاری)</RehashLabel>
                <div className="mt-2" dir="ltr">
                  <I18nProvider locale="fa-IR-u-ca-persian">
                    <DatePicker
                      className="w-full"
                      classNames={{ label: "text-black dark:text-white" }}
                      name="birthdate"
                      label={undefined}
                      aria-labelledby="birthdate-label"
                      labelPlacement="inside"
                      variant="bordered"
                      color="success"
                      isRequired={false}
                      granularity="day"
                      onChange={(date: DateValue | null) => {
                        const strValue = date ? date.toString() : "";
                        // NOTE: This might be Persian calendar string; backend needs YYYY-MM-DD (gregorian).
                        // If your DatePicker returns gregorian-like YYYY-MM-DD, this works.
                        setDraftBirthdateRaw(strValue);
                      }}
                      validationBehavior="native"
                    />
                  </I18nProvider>
                </div>
              </div>

              {/* gender selector */}
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <GenderSelector
                  formId="profile-form"
                  defaultValue={(draft?.gender ?? "none") as Gender}
                  onChange={(g: Gender) =>
                    setDraft((p) => (p ? { ...p, gender: g } : p))
                  }
                />
              </div>

              {/* activities (link only) */}
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-right text-sm font-bold text-gray-900">
                    فعالیت‌های مورد علاقه
                  </div>
                  <Link
                    href="/profile/activity"
                    className="inline-flex items-center gap-2 rounded-full bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 ring-1 ring-gray-100 hover:bg-gray-100"
                  >
                    ویرایش
                  </Link>
                </div>

                {profile?.favoriteActivities?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.favoriteActivities.map((a) => (
                      <span
                        key={a.id}
                        className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm"
                      >
                        {a.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-gray-50 px-4 py-4 text-sm text-gray-500 ring-1 ring-gray-100">
                    هنوز فعالیت مورد علاقه‌ای ثبت نشده است.
                  </div>
                )}
              </div>

              {/* actions */}
              <div className="mt-6 flex gap-3">
                <div className="flex-1">
                  <RehashButton
                    text={saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
                    type="button"
                    isFullWidth
                    customColor="green"
                    isDisabled={saving}
                    onClick={save}
                  />
                </div>
                <div className="flex-1">
                  <RehashButton
                    text="انصراف"
                    type="button"
                    isFullWidth
                    customColor="white"
                    isBordered
                    isDisabled={saving}
                    onClick={cancelEdit}
                  />
                </div>
              </div>
            </>
          )}

          {loading && (
            <div className="mt-6 text-center text-sm text-gray-500">
              در حال بارگذاری...
            </div>
          )}
        </div>
      </div>

      {/* Hidden inputs for camera/gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onPickAvatarFile(e.target.files?.[0])}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onPickAvatarFile(e.target.files?.[0])}
      />

      {/* Avatar picker bottomsheet */}
      <RehashBottomSheet
        isOpen={isAvatarSheetOpen}
        onClose={() => setIsAvatarSheetOpen(false)}
      >
        <div className="space-y-3" dir="rtl">
          <div className="text-right text-sm font-bold text-gray-900">
            انتخاب تصویر پروفایل
          </div>

          <div className="grid grid-cols-2 gap-3">
            <RehashButton
              text="دوربین"
              type="button"
              isFullWidth
              customColor="green"
              onClick={() => {
                setIsAvatarSheetOpen(false);
                cameraInputRef.current?.click();
              }}
            />
            <RehashButton
              text="گالری"
              type="button"
              isFullWidth
              customColor="white"
              isBordered
              onClick={() => {
                setIsAvatarSheetOpen(false);
                galleryInputRef.current?.click();
              }}
            />
          </div>

          <div className="pt-1">
            <RehashButton
              text="انصراف"
              type="button"
              isFullWidth
              customColor="white"
              isBordered
              onClick={() => setIsAvatarSheetOpen(false)}
            />
          </div>
        </div>
      </RehashBottomSheet>
    </div>
  );
}
