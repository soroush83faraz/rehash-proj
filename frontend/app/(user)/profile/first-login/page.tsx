// app/(user)/profile/first-login/page.tsx
// First-login profile completion — rebuilt in the current design system
// (twilight hero + reputation-ring avatar + filled fields + sticky CTA),
// matching the profile edit experience. Logic preserved: GET /profile prefill,
// avatar upload, PATCH /profile, then route into the app.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { DatePicker } from "@heroui/react";
import { I18nProvider } from "@react-aria/i18n";
import type { DateValue } from "@internationalized/date";
import { Camera } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { uploadProfileAvatar } from "@/lib/avatarUploader";

import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashLabel from "@/components/ui/typography/RehashLabel";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import ReputationRing from "@/components/profile/ReputationRing";
import GenderSelector from "../components/genderselector";

type Gender = "MALE" | "FEMALE" | "none";

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname?: string;
  birthdate: string | null;
  avatarUrl: string | null;
  gender: Gender | "OTHER" | null;
};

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

function toGender(g: ProfileResponse["gender"]): Gender {
  return g === "MALE" || g === "FEMALE" ? g : "none";
}

function EditField({
  label,
  value,
  onChange,
  placeholder,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-label font-semibold text-content">
        {label}
        {required && <span className="text-accent"> *</span>}
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[var(--radius-md)] border border-transparent bg-haze px-4 py-3 text-right text-body text-content outline-none transition-colors placeholder:text-content-muted focus:border-accent"
      />
    </div>
  );
}

export default function FirstLoginPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<Gender>("none");
  const [birthdateRaw, setBirthdateRaw] = useState("");
  const [currentBirthdate, setCurrentBirthdate] = useState<string | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const fetchProfile = async () => {
    const res = await apiFetch("/profile", { method: "GET" });
    if (!res.ok) throw new Error("GET /profile failed");
    const data = (await res.json()) as ProfileResponse;
    setFirstName(data.firstName ?? "");
    setLastName(data.lastName ?? "");
    setNickname(data.nickname ?? "");
    setGender(toGender(data.gender));
    setCurrentBirthdate(data.birthdate ?? null);
    setAvatarUrl(data.avatarUrl ?? null);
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
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Upload the avatar without refetching the whole profile, so in-progress
  // typing in the form fields is never wiped underneath the user.
  const onPickAvatarFile = async (file?: File | null) => {
    if (!file) return;
    setIsAvatarSheetOpen(false);
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarPreviewUrl(URL.createObjectURL(file));
    setIsUploadingAvatar(true);
    try {
      const { avatarUrl: uploaded } = await uploadProfileAvatar(file);
      if (uploaded) setAvatarUrl(uploaded);
      showRehashToast({ type: "success", message: "تصویر پروفایل ذخیره شد." });
    } catch (e: any) {
      showRehashToast({
        type: "error",
        message: e?.message || "آپلود تصویر انجام نشد. دوباره تلاش کنید.",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const save = async () => {
    const fn = firstName.trim();
    const nn = nickname.trim();
    if (!fn || !nn) {
      showRehashToast({ type: "error", message: "نام و نام نمایشی الزامی هستند" });
      return;
    }
    setSaving(true);
    try {
      const g = gender === "none" ? undefined : gender;
      const bd = toYMD(birthdateRaw || currentBirthdate);
      const body: Record<string, unknown> = {
        firstName: fn,
        lastName: lastName.trim() || null,
        nickname: nn,
      };
      if (g) body.gender = g;
      if (bd) body.birthdate = bd;

      const res = await apiFetch("/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("PATCH /profile failed");

      showRehashToast({ type: "success", message: "پروفایل با موفقیت ذخیره شد." });
      router.push("/");
    } catch {
      showRehashToast({ type: "error", message: "خطا در به‌روزرسانی پروفایل" });
    } finally {
      setSaving(false);
    }
  };

  const displayAvatar = avatarPreviewUrl || avatarUrl || null;
  const initial = (nickname.trim() || firstName.trim() || "U").charAt(0).toUpperCase();

  return (
    <div dir="rtl" className="min-h-dvh bg-canvas pb-32">
      {/* ---------------- Twilight hero ---------------- */}
      <header
        className="relative overflow-hidden rounded-b-[var(--radius-xl)] pb-7 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <RehashAppBar variant="glass" title="تکمیل پروفایل" backHref="/login" />

        <div className="mt-1 flex flex-col items-center px-6 text-center">
          <div className="relative">
            <ReputationRing rating={null} avatarUrl={displayAvatar} initial={initial} size={104} />
            <button
              type="button"
              onClick={() => setIsAvatarSheetOpen(true)}
              disabled={isUploadingAvatar || loading}
              className="absolute -bottom-1 left-0 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-on-accent shadow-elev-2 transition-transform active:scale-95 disabled:opacity-60"
              aria-label="انتخاب تصویر پروفایل"
            >
              <Camera className="h-[18px] w-[18px]" />
            </button>
          </div>

          <h1 className="mt-4 font-display text-title font-extrabold text-white">
            خوش آمدید
          </h1>
          <p className="mt-1.5 max-w-xs text-caption leading-relaxed text-white/70">
            برای شروع، اطلاعات پایه‌ای پروفایل خود را کامل کنید. نام و نام نمایشی
            الزامی و بقیه اختیاری هستند.
          </p>
        </div>
      </header>

      {/* ---------------- Body ---------------- */}
      <div className="mx-auto mt-5 max-w-lg space-y-5 px-4">
        <div className="rounded-[var(--radius-xl)] bg-surface p-4 shadow-elev-1 space-y-4">
          <EditField
            label="نام"
            value={firstName}
            onChange={setFirstName}
            placeholder="نام خود را وارد کنید"
            required
          />
          <EditField
            label="نام خانوادگی"
            value={lastName}
            onChange={setLastName}
            placeholder="در صورت تمایل وارد کنید"
          />
          <EditField
            label="نام نمایشی"
            value={nickname}
            onChange={setNickname}
            placeholder="نامی که دیگران مشاهده می‌کنند"
            required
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
                    setBirthdateRaw(date ? date.toString() : "")
                  }
                  validationBehavior="native"
                />
              </I18nProvider>
              {currentBirthdate && (
                <p className="mt-1 text-micro text-content-muted">
                  فعلی: {formatJalaliDate(currentBirthdate)}
                </p>
              )}
            </div>
          </div>

          <GenderSelector
            formId="first-login-form"
            defaultValue={gender}
            onChange={(g: Gender) => setGender(g)}
          />
        </div>
      </div>

      {/* ---------------- Sticky CTA (chrome is hidden here → pin to bottom) ---------------- */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center">
        <div className="w-full max-w-lg border-t border-line bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <RehashButton
            text={saving ? "در حال ذخیره..." : "تکمیل و ورود"}
            onPress={save}
            isLoading={saving}
            isDisabled={loading}
            customSize="medium"
            className="rounded-2xl font-semibold text-[1.05rem]"
          />
        </div>
      </div>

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
          <div className="text-subhead font-bold text-content">انتخاب تصویر پروفایل</div>
          <div className="grid grid-cols-2 gap-3">
            <RehashButton
              text="دوربین"
              type="button"
              isFullWidth
              customColor="green"
              isDisabled={isUploadingAvatar}
              onClick={() => cameraInputRef.current?.click()}
            />
            <RehashButton
              text="گالری"
              type="button"
              isFullWidth
              customColor="white"
              isBordered
              isDisabled={isUploadingAvatar}
              onClick={() => galleryInputRef.current?.click()}
            />
          </div>
        </div>
      </RehashBottomSheet>
    </div>
  );
}
