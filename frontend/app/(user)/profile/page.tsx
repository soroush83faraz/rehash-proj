// app/(user)/profile/page.tsx — redesigned (stats-forward hero)
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import GenderSelector from "./components/genderselector";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";
import Skeleton from "@/components/ui/feedback/Skeleton";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";

import { DatePicker } from "@heroui/react";
import { I18nProvider } from "@react-aria/i18n";
import type { DateValue } from "@internationalized/date";

import { apiFetch } from "@/lib/api";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { uploadProfileAvatar } from "@/lib/avatarUploader";
import { Pencil, Camera, Tag } from "lucide-react";

type Gender = "MALE" | "FEMALE" | "none";
type FavoriteActivity = { id: string; name: string; showcaseImageUrl?: string };
type FavoriteActivitiesShape =
  | FavoriteActivity[]
  | Partial<Record<string, FavoriteActivity[]>>
  | unknown;

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname?: string;
  birthdate: string | null;
  avatarUrl: string | null;
  gender: Gender;
  favoriteActivities?: FavoriteActivitiesShape;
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
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function normalizeFavoriteActivities(
  raw: FavoriteActivitiesShape
): FavoriteActivity[] {
  if (Array.isArray(raw)) return raw as FavoriteActivity[];
  if (raw && typeof raw === "object") {
    const out: FavoriteActivity[] = [];
    for (const v of Object.values(raw as Record<string, unknown>)) {
      if (Array.isArray(v)) out.push(...(v as FavoriteActivity[]));
    }
    return out;
  }
  return [];
}

const fa = (n: number) => n.toLocaleString("fa-IR");

/** A single hero statistic. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center">
      <span className="font-display text-2xl font-extrabold text-accent">
        {value}
      </span>
      <span className="mt-0.5 text-caption text-white/70">{label}</span>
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

  // derived counts for the stats hero (best-effort, graceful on failure)
  const [hostedCount, setHostedCount] = useState<number | null>(null);
  const [joinedCount, setJoinedCount] = useState<number | null>(null);

  const safeFavoriteActivities: FavoriteActivity[] = useMemo(() => {
    return normalizeFavoriteActivities(profile?.favoriteActivities).filter(
      (x) =>
        x &&
        typeof x === "object" &&
        typeof (x as any).id === "string" &&
        typeof (x as any).name === "string"
    );
  }, [profile?.favoriteActivities]);

  const age = useMemo(() => calcAge(profile?.birthdate), [profile?.birthdate]);

  const fetchProfile = async () => {
    const res = await apiFetch("/profile", { method: "GET" });
    if (!res.ok) throw new Error("GET /profile failed");
    setProfile((await res.json()) as ProfileResponse);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await fetchProfile();
      } catch {
        showRehashToast({ type: "error", message: "خطا در دریافت اطلاعات پروفایل" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Best-effort hosted/joined counts (mirrors My-Activities: no location needed).
  useEffect(() => {
    let alive = true;
    const count = async (filter: Record<string, unknown>) => {
      const res = await apiFetch("/events/search", {
        method: "POST",
        body: JSON.stringify({
          filter,
          pagination: { cursor: 0, limit: 100 },
          fields: ["id"],
        }),
      });
      if (!res.ok) throw new Error("search failed");
      const data = await res.json();
      return Array.isArray(data) ? data.length : 0;
    };
    (async () => {
      try {
        const [h, j] = await Promise.all([
          count({ is_host: true }),
          count({ is_member: true }),
        ]);
        if (alive) {
          setHostedCount(h);
          setJoinedCount(j);
        }
      } catch {
        /* leave as null → shows — */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const startEdit = () => {
    if (!profile) return;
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

  const onPickAvatarFile = async (file?: File | null) => {
    if (!file) return;
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarPreviewUrl(URL.createObjectURL(file));
    try {
      await uploadProfileAvatar(file, { afterUpload: fetchProfile });
      showRehashToast({ type: "success", message: "تصویر پروفایل ذخیره شد." });
    } catch (e: any) {
      showRehashToast({
        type: "error",
        message: e?.message || "آپلود تصویر انجام نشد. دوباره تلاش کنید.",
      });
    }
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const gender = draft.gender === "none" ? undefined : draft.gender;
      const birthdate = toYMD(draftBirthdateRaw || draft.birthdate);
      const body: Record<string, unknown> = {
        firstName: draft.firstName,
        lastName: draft.lastName,
        nickname: (draft.nickname ?? "").trim(),
      };
      if (gender) body.gender = gender;
      if (birthdate) body.birthdate = birthdate;

      const res = await apiFetch("/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("PATCH /profile failed");
      setProfile((await res.json()) as ProfileResponse);
      setIsEditing(false);
      setDraft(null);
      setDraftBirthdateRaw("");
      showRehashToast({ type: "success", message: "تغییرات با موفقیت ذخیره شد." });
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
    "https://placehold.co/160x160/png?text=%20";
  const fullName = profile
    ? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim()
    : "";
  const headerTitle =
    (profile?.nickname ?? "").trim().length > 0
      ? (profile?.nickname as string)
      : fullName || "کاربر";
  const genderLabel =
    profile?.gender === "MALE"
      ? "مرد"
      : profile?.gender === "FEMALE"
        ? "زن"
        : "ترجیح می‌دهم نگویم";

  return (
    <div dir="rtl" className="min-h-dvh bg-canvas pb-28 md:pb-10 md:pr-60">
      {/* ---------------- Stats-forward hero ---------------- */}
      <header
        className="relative overflow-hidden rounded-b-[var(--radius-xl)] pb-6 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        {/* modern glass app-bar (title + edit / cancel action) */}
        <RehashAppBar
          variant="glass"
          title="پروفایل"
          right={
            isEditing ? (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="rounded-full bg-white/10 px-4 py-2 text-label font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 disabled:opacity-50"
              >
                انصراف
              </button>
            ) : profile ? (
              <button
                type="button"
                onClick={startEdit}
                aria-label="ویرایش پروفایل"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                <Pencil className="h-[18px] w-[18px]" />
              </button>
            ) : undefined
          }
        />

        {/* avatar + name */}
        <div className="mt-1 flex flex-col items-center px-5 text-center">
          <div className="relative h-20 w-20">
            <div className="h-20 w-20 overflow-hidden rounded-full bg-elevated ring-4 ring-accent/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatarSrc} alt="avatar" className="h-full w-full object-cover" />
            </div>
            {isEditing && (
              <button
                type="button"
                onClick={() => setIsAvatarSheetOpen(true)}
                className="absolute -bottom-1 -left-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-on-accent shadow-elev-2"
                aria-label="تغییر تصویر پروفایل"
              >
                <Camera className="h-4 w-4" />
              </button>
            )}
          </div>

          <h1 className="mt-3 font-display text-title font-extrabold text-white">
            {loading ? "…" : headerTitle}
          </h1>
          {!loading && fullName && profile?.nickname && (
            <p className="mt-0.5 text-caption text-white/60">{fullName}</p>
          )}
        </div>

        {/* stats */}
        <div className="mx-5 mt-5 flex items-stretch rounded-[var(--radius-lg)] bg-white/10 px-2 py-3 backdrop-blur">
          <Stat
            value={hostedCount == null ? "—" : fa(hostedCount)}
            label="میزبانی"
          />
          <span className="w-px self-stretch bg-white/15" />
          <Stat
            value={joinedCount == null ? "—" : fa(joinedCount)}
            label="شرکت"
          />
          <span className="w-px self-stretch bg-white/15" />
          <Stat value={fa(safeFavoriteActivities.length)} label="علاقه‌مندی" />
        </div>
      </header>

      {/* ---------------- Body ---------------- */}
      <div className="mx-auto mt-4 max-w-md space-y-4 px-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full" rounded="xl" />
            <Skeleton className="h-28 w-full" rounded="xl" />
          </div>
        ) : !isEditing ? (
          <>
            {/* identity card */}
            <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1">
              <h2 className="mb-1 font-display text-heading text-content">
                مشخصات
              </h2>
              <div className="divide-y divide-line">
                <InfoRow label="نام" value={profile?.firstName ?? ""} />
                <InfoRow label="نام خانوادگی" value={profile?.lastName ?? ""} />
                <InfoRow label="نام مستعار" value={profile?.nickname ?? ""} />
                <InfoRow
                  label="تاریخ تولد"
                  value={profile?.birthdate ? formatJalaliDate(profile.birthdate) : "ثبت نشده"}
                />
                <InfoRow label="جنسیت" value={genderLabel} />
                <InfoRow label="سن" value={age == null ? "—" : fa(age)} />
              </div>
            </div>

            {/* favorite activities */}
            <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-heading text-content">
                  فعالیت‌های مورد علاقه
                </h2>
                <Link
                  href="/profile/activity"
                  className="rounded-full bg-haze px-4 py-1.5 text-label font-semibold text-content transition-colors hover:bg-content/5"
                >
                  ویرایش
                </Link>
              </div>
              {safeFavoriteActivities.length ? (
                <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                  {safeFavoriteActivities.map((a) => (
                    <div key={a.id} className="w-24 shrink-0">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius-md)] bg-brand ring-1 ring-line">
                        {a.showcaseImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={a.showcaseImageUrl}
                            alt={a.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Tag className="h-6 w-6 text-accent" />
                          </div>
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-center text-caption font-medium text-content">
                        {a.name}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-[var(--radius-md)] bg-haze px-4 py-4 text-body text-content-muted">
                  هنوز فعالیت مورد علاقه‌ای ثبت نشده است.
                </div>
              )}
            </div>
          </>
        ) : (
          /* ---------------- Edit mode ---------------- */
          <div className="space-y-4">
            <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1 space-y-4">
              <EditField
                label="نام"
                value={draft?.firstName ?? ""}
                onChange={(v) => setDraft((p) => (p ? { ...p, firstName: v } : p))}
              />
              <EditField
                label="نام خانوادگی"
                value={draft?.lastName ?? ""}
                onChange={(v) => setDraft((p) => (p ? { ...p, lastName: v } : p))}
              />
              <EditField
                label="نام مستعار"
                value={draft?.nickname ?? ""}
                onChange={(v) => setDraft((p) => (p ? { ...p, nickname: v } : p))}
              />

              <div>
                <RehashLabel required={false}>تاریخ تولد (اختیاری)</RehashLabel>
                <div className="mt-2" dir="ltr">
                  <I18nProvider locale="fa-IR-u-ca-persian">
                    <DatePicker
                      className="w-full"
                      classNames={{ label: "text-content" }}
                      name="birthdate"
                      aria-label="تاریخ تولد"
                      labelPlacement="inside"
                      variant="bordered"
                      color="primary"
                      granularity="day"
                      onChange={(date: DateValue | null) =>
                        setDraftBirthdateRaw(date ? date.toString() : "")
                      }
                      validationBehavior="native"
                    />
                  </I18nProvider>
                  {profile?.birthdate && (
                    <p className="mt-1 text-micro text-content-muted">
                      فعلی: {formatJalaliDate(profile.birthdate)}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <GenderSelector
                  formId="profile-form"
                  defaultValue={(draft?.gender ?? "none") as Gender}
                  onChange={(g: Gender) =>
                    setDraft((p) => (p ? { ...p, gender: g } : p))
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* sticky save bar (cancel lives in the app-bar) */}
      {isEditing && (
        <SubmitBar
          isLoading={saving}
          onSubmit={save}
          text="ذخیره تغییرات"
          loadingText="در حال ذخیره..."
        />
      )}

      {/* hidden file inputs */}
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

      {/* avatar source sheet */}
      <RehashBottomSheet
        isOpen={isAvatarSheetOpen}
        onClose={() => setIsAvatarSheetOpen(false)}
        contentClassName="bg-elevated"
      >
        <div className="space-y-3" dir="rtl">
          <div className="text-subhead font-bold text-content">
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

function EditField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-label font-semibold text-content">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[var(--radius-md)] border border-transparent bg-haze px-4 py-3 text-right text-body text-content outline-none transition-colors placeholder:text-content-muted focus:border-accent"
      />
    </div>
  );
}
