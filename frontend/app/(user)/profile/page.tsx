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

import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

type Gender = "MALE" | "FEMALE" | "none";

type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL";

type FavoriteActivity = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type FavoriteActivitiesByCategory = Partial<
  Record<ActivityCategory, FavoriteActivity[]>
>;

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname?: string;
  birthdate: string | null;
  avatarUrl: string | null;
  gender: Gender;
  // backend can return either grouped object or an array (be defensive)
  favoriteActivities?:
    | FavoriteActivitiesByCategory
    | FavoriteActivity[]
    | unknown;
};

const DEBUG = true;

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

async function previewResponse(res: Response) {
  const ct = res.headers.get("content-type") || "";
  try {
    if (ct.includes("application/json")) {
      const j = await res.clone().json();
      return { kind: "json" as const, value: j };
    }
    const t = await res.clone().text();
    return { kind: "text" as const, value: t.slice(0, 800) };
  } catch {
    return { kind: "none" as const, value: null };
  }
}

// Backend endpoint
const AVATAR_UPLOAD_PATH = "/profile/avatar";

function isActivity(x: any): x is FavoriteActivity {
  return (
    x &&
    typeof x === "object" &&
    typeof x.id === "string" &&
    typeof x.name === "string"
  );
}

function normalizeFavoriteActivities(raw: unknown): FavoriteActivity[] {
  // Case 1: backend returns grouped object: { SPORTS: [...], FUN: [...], ... }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const flattened: FavoriteActivity[] = [];

    for (const v of Object.values(obj)) {
      if (Array.isArray(v)) {
        for (const item of v) {
          if (isActivity(item)) flattened.push(item);
        }
      }
    }

    // de-dup by id just in case
    const byId = new Map<string, FavoriteActivity>();
    for (const a of flattened) byId.set(a.id, a);
    return Array.from(byId.values());
  }

  // Case 2: backend returns array: [{id,name}, ...]
  if (Array.isArray(raw)) {
    return raw.filter(isActivity);
  }

  return [];
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileResponse | null>(null);

  const [draftBirthdateRaw, setDraftBirthdateRaw] = useState<string>("");

  const [saving, setSaving] = useState(false);

  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);

  // ✅ FIX: backend returns favoriteActivities as grouped object (SPORTS/FUN/INTELLECTUAL)
  const safeFavoriteActivities: FavoriteActivity[] = useMemo(() => {
    return normalizeFavoriteActivities(profile?.favoriteActivities);
  }, [profile?.favoriteActivities]);

  const age = useMemo(() => calcAge(profile?.birthdate), [profile?.birthdate]);

  const fetchProfile = async () => {
    if (DEBUG) console.log("[ProfilePage] GET /profile start");
    const res = await apiFetch("/profile", { method: "GET" });
    if (DEBUG)
      console.log("[ProfilePage] GET /profile resp", res.status, res.ok);

    const preview = await previewResponse(res);
    if (DEBUG) console.log("[ProfilePage] GET /profile preview", preview);

    if (!res.ok) {
      throw new Error(
        typeof preview.value === "string"
          ? preview.value
          : (preview.value as any)?.message || "GET /profile failed"
      );
    }

    const data = (await res.json()) as ProfileResponse;
    if (DEBUG) console.log("[ProfilePage] GET /profile parsed", data);
    setProfile(data);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await fetchProfile();
      } catch (e) {
        if (DEBUG) console.error("[ProfilePage] GET /profile error", e);
        showRehashToast({
          type: "error",
          message: "خطا در دریافت اطلاعات پروفایل",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const startEdit = () => {
    if (!profile) return;
    if (DEBUG) console.log("[ProfilePage] startEdit()", profile);

    setDraft(structuredClone(profile));
    setDraftBirthdateRaw(toYMD(profile.birthdate));

    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarPreviewUrl(null);

    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setDraft(null);
    setDraftBirthdateRaw("");

    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarPreviewUrl(null);

    setIsAvatarSheetOpen(false);
  };

  const uploadAvatar = async (file: File) => {
    const form = new FormData();
    form.append("avatar", file);

    if (DEBUG) console.log("[ProfilePage] POST /profile/avatar");

    const res = await apiFetch("/profile/avatar", {
      method: "POST",
      body: form,
    });

    const preview = await previewResponse(res);
    if (DEBUG)
      console.log(
        "[ProfilePage] avatar upload resp",
        res.status,
        res.ok,
        preview
      );

    if (!res.ok) {
      throw new Error(
        typeof preview.value === "string"
          ? preview.value
          : (preview.value as any)?.message || "Avatar upload failed"
      );
    }

    // Backend may or may not return avatarUrl → ALWAYS refresh profile
    await fetchProfile();

    showRehashToast({
      type: "success",
      message: "تصویر پروفایل با موفقیت ذخیره شد.",
    });
  };

  const onPickAvatarFile = async (file?: File | null) => {
    if (!file) return;

    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    const localUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(localUrl);

    try {
      await uploadAvatar(file);
      // after success, we can keep preview or clear it.
      // clearing makes it rely on persisted URL.
      if (localUrl) URL.revokeObjectURL(localUrl);
      setAvatarPreviewUrl(null);
    } catch (e) {
      if (DEBUG) console.error("[ProfilePage] avatar upload error", e);
      showRehashToast({
        type: "error",
        message:
          e instanceof Error
            ? e.message
            : "آپلود تصویر انجام نشد. دوباره تلاش کنید.",
      });
    }
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);

    try {
      // backend expects MALE/FEMALE only
      const gender = draft.gender === "none" ? undefined : draft.gender;

      const birthdate = toYMD(draftBirthdateRaw || draft.birthdate);

      // build payload ONLY with valid fields
      const body: Record<string, unknown> = {
        firstName: draft.firstName,
        lastName: draft.lastName,
        nickname: (draft.nickname ?? "").trim(),
      };

      // only add gender/birthdate if present
      if (gender) body.gender = gender;
      if (birthdate) body.birthdate = birthdate;

      if (DEBUG) console.log("[ProfilePage] PATCH /profile body", body);

      const res = await apiFetch("/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });

      const ct = res.headers.get("content-type") || "";
      const errorPayload = !res.ok
        ? ct.includes("application/json")
          ? await res
              .clone()
              .json()
              .catch(() => null)
          : await res
              .clone()
              .text()
              .catch(() => "")
        : null;

      if (DEBUG)
        console.log("[ProfilePage] PATCH /profile resp", {
          ok: res.ok,
          status: res.status,
          errorPayload,
        });

      if (!res.ok) {
        throw new Error(
          typeof errorPayload === "string"
            ? errorPayload
            : JSON.stringify(
                errorPayload ?? { message: "PATCH /profile failed" }
              )
        );
      }

      const updated = (await res.json()) as ProfileResponse;
      if (DEBUG) console.log("[ProfilePage] PATCH /profile parsed", updated);

      setProfile(updated);
      setIsEditing(false);
      setDraft(null);
      setDraftBirthdateRaw("");

      showRehashToast({
        type: "success",
        message: "تغییرات با موفقیت ذخیره شد.",
      });
    } catch (e) {
      if (DEBUG) console.error("[ProfilePage] SAVE ERROR", e);
      showRehashToast({
        type: "error",
        message:
          e instanceof Error
            ? e.message
            : "ذخیره‌سازی انجام نشد. دوباره تلاش کنید.",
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

  const headerTitle =
    (profile?.nickname ?? "").trim().length > 0
      ? (profile?.nickname as string)
      : fullName;

  const birthdateDisplay = profile?.birthdate
    ? formatJalaliDate(profile.birthdate)
    : "ثبت نشده";

  const memberSinceDisplay = "—";

  return (
    <div dir="rtl" className="min-h-screen bg-white">
      <div className="sticky top-1 z-10 bg-white">
        <RehashBackLink href="/map" className="justify-start px-4" />
        <div className="flex justify-center items-center text-base font-bold text-gray-900">
          پروفایل کاربر
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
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

          <div className="flex items-center justify-start gap-3 pl-12">
            <div className="relative h-16 w-16">
              <div className="h-16 w-16 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarSrc}
                  alt="avatar"
                  className="h-full w-full object-cover"
                />
              </div>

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

                {safeFavoriteActivities.length ? (
                  <div className="flex flex-wrap gap-2">
                    {safeFavoriteActivities.map((a) => (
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
                        setDraftBirthdateRaw(strValue);
                      }}
                      validationBehavior="native"
                    />
                  </I18nProvider>
                </div>
              </div>

              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <GenderSelector
                  formId="profile-form"
                  defaultValue={(draft?.gender ?? "none") as Gender}
                  onChange={(g: Gender) =>
                    setDraft((p) => (p ? { ...p, gender: g } : p))
                  }
                />
              </div>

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
        </div>
      </div>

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
        </div>
      </RehashBottomSheet>
    </div>
  );
}
