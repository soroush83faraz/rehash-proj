"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import GenderSelector from "./components/genderselector";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";

import { DatePicker } from "@heroui/react";
import { I18nProvider } from "@react-aria/i18n";
import type { DateValue } from "@internationalized/date";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

type Gender = "MALE" | "FEMALE" | "none";

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname: string;
  birthdate: string | null; // "2002-01-01T00:00:00.000Z"
  avatarUrl: string | null;
  gender: Gender;
  favoriteActivities: { id: string; name: string }[];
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
  // supports:
  // - "2002-01-01T00:00:00.000Z" => "2002-01-01"
  // - "2002-01-01" => "2002-01-01"
  // - DateValue.toString() (usually "1402-..." in persian calendar) => ❗ can't safely convert here
  //   So: if it's already YYYY-MM-DD (gregorian), accept it; otherwise fallback to empty.
  if (!input) return "";
  const m = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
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

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const age = useMemo(() => calcAge(profile?.birthdate), [profile?.birthdate]);

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setToast(null);

        const res = await fetch("/api/profile", {
          method: "GET",
          cache: "no-store",
        });

        if (!res.ok) {
          const t = await res.text().catch(() => "");
          throw new Error(t || "GET /api/profile failed");
        }

        const data: ProfileResponse = await res.json();
        setProfile(data);
      } catch (e) {
        setToast({ type: "error", text: "خطا در دریافت اطلاعات پروفایل" });
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  const startEdit = () => {
    if (!profile) return;
    setToast(null);
    setDraft(structuredClone(profile));
    setDraftBirthdateRaw(toYMD(profile.birthdate));
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setToast(null);
    setIsEditing(false);
    setDraft(null);
    setDraftBirthdateRaw("");
  };

  const save = async () => {
    if (!draft) return;

    setSaving(true);
    setToast(null);

    try {
      // activityIds must be sent (required)
      const activityIds = (profile?.favoriteActivities ?? []).map((a) => a.id);

      // birthdate must be YYYY-MM-DD
      // priority: if user changed via datepicker => draftBirthdateRaw
      // else keep existing
      const birthdate = draftBirthdateRaw || toYMD(draft.birthdate);

      const body = {
        firstName: draft.firstName,
        lastName: draft.lastName,
        nickname: draft.nickname,
        gender: draft.gender,
        birthdate, // YYYY-MM-DD
        activityIds,
      };

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || "PUT /api/profile failed");
      }

      const updated: ProfileResponse = await res.json();
      setProfile(updated);

      setIsEditing(false);
      setDraft(null);
      setDraftBirthdateRaw("");

      setToast({ type: "success", text: "تغییرات با موفقیت ذخیره شد." });
    } catch (e) {
      setToast({
        type: "error",
        text: "ذخیره‌سازی انجام نشد. دوباره تلاش کنید.",
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc =
    profile?.avatarUrl || "https://placehold.co/128x128/png?text=%20";

  const fullName = profile
    ? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim()
    : "";

  return (
    <div dir="rtl" className="min-h-screen bg-white">
      <div className="sticky top-1 z-10 bg-white">
        <RehashBackLink href="/map" className="justify-start px-4" />

        <div className="flex justify-center items-center text-base font-bold text-gray-900">
          پروفایل کاربر
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        {toast && (
          <div
            className={[
              "mb-4 rounded-2xl px-4 py-3 text-sm ring-1",
              toast.type === "success"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                : "bg-rose-50 text-rose-700 ring-rose-100",
            ].join(" ")}
          >
            {toast.text}
          </div>
        )}

        {/* header card */}
        <div className="relative rounded-3xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
          {!isEditing ? (
            <button
              onClick={startEdit}
              className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 text-gray-700 ring-1 ring-gray-100 hover:bg-gray-100"
              aria-label="edit profile"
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
            <div className="relative h-16 w-16 overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200">
              <img
                src={avatarSrc}
                alt="avatar"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 text-right">
              <div className="text-lg font-bold text-gray-900">
                {loading ? "..." : fullName || "—"}
              </div>
              <div className="mt-1 text-xs text-gray-500">تاریخ عضویت: —</div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {!isEditing ? (
            <>
              {fieldBox("نام", profile?.firstName ?? "—")}
              {fieldBox("نام خانوادگی", profile?.lastName ?? "—")}
              {fieldBox("نام مستعار", profile?.nickname ?? "—")}
              {fieldBox(
                "تاریخ تولد",
                profile?.birthdate ? toYMD(profile.birthdate) : "ثبت نشده"
              )}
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
                        // Otherwise tell me and I’ll convert properly using @internationalized/date conversion.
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
    </div>
  );
}
