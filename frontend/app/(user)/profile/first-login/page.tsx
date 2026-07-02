// app/signup/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import RehashForm, { FieldConfig } from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import GenderSelector from "../components/genderselector";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashDescription from "@/components/ui/typography/RehashDescription";
import RehashLabel from "@/components/ui/typography/RehashLabel";
import RehashText from "@/components/ui/typography/RehashText";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { useRouter } from "next/navigation";
import { uploadProfileAvatar } from "@/lib/avatarUploader";
import { Camera } from "lucide-react";

type Gender = "MALE" | "FEMALE" | "none";

type ProfileResponse = {
  firstName: string;
  lastName: string;
  nickname?: string;
  birthdate: string | null;
  avatarUrl: string | null;
  gender: Gender;
};

const DEBUG = true;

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

function toYMD(input: string | null | undefined) {
  if (!input) return "";
  const m = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
}

export default function SignupForm() {
  const formId = "signup-form";
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  const [showProfileActions, setShowProfileActions] = useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const fields: FieldConfig[] = [
    {
      kind: "input",
      name: "firstName",
      label: "نام",
      placeholder: "نام خود را وارد کنید",
      type: "text",
      autoComplete: "name",
      errorMessage: "نام الزامی است",
    },
    {
      kind: "input",
      name: "lastName",
      label: "نام خانوادگی (اختیاری)",
      placeholder: "در صورت تمایل وارد کنید",
      type: "text",
      isRequired: false,
      autoComplete: "family-name",
      errorMessage: "نام خانوادگی الزامی است",
    },
    {
      kind: "input",
      name: "nickname",
      label: "نام نمایشی",
      placeholder: "نامی که دیگران در برنامه مشاهده میکنند",
      type: "text",
      autoComplete: "name",
      errorMessage: "نام الزامی است",
    },
    {
      kind: "datePicker",
      name: "birthday",
      label: "تاریخ تولد (اختیاری)",
      variant: "bordered",
      color: "success",
      isRequired: false,
    },
  ];

  // ✅ IMPORTANT: return Promise<void> so it can be used as afterUpload callback
  const fetchProfile = async (): Promise<void> => {
    if (DEBUG) console.log("[SignupPage] GET /profile start");
    const res = await apiFetch("/profile", { method: "GET" });
    if (DEBUG)
      console.log("[SignupPage] GET /profile resp", res.status, res.ok);

    const preview = await previewResponse(res);
    if (DEBUG) console.log("[SignupPage] GET /profile preview", preview);

    if (!res.ok) {
      throw new Error(
        typeof preview.value === "string"
          ? preview.value
          : "GET /profile failed"
      );
    }

    const data = (await res.json()) as ProfileResponse;
    if (DEBUG) console.log("[SignupPage] GET /profile parsed", data);

    setProfile(data);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await fetchProfile();
      } catch (e) {
        if (DEBUG) console.error("[SignupPage] GET /profile error", e);
        showRehashToast({
          type: "error",
          message: "خطا در دریافت اطلاعات پروفایل",
        });
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickAvatarFile = async (file?: File | null) => {
    if (!file) return;

    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    const localUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(localUrl);

    setIsUploadingAvatar(true);
    try {
      // ✅ afterUpload must be () => void | Promise<void>
      await uploadProfileAvatar(file, { afterUpload: fetchProfile });
      showRehashToast({ message: "تصویر پروفایل ذخیره شد", type: "success" });
    } catch (e: any) {
      showRehashToast({
        message: e?.message || "آپلود تصویر انجام نشد",
        type: "error",
      });
    } finally {
      setIsUploadingAvatar(false);
      setShowProfileActions(false);
    }
  };

  const handleFormSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const firstName = String(values.firstName || "").trim();
    const lastName = String(values.lastName || "").trim();
    const nickname = String(values.nickname || "").trim();
    const rawGender = String(values.gender || "").trim();
    const birthdayRaw = values.birthday ? String(values.birthday) : undefined;

    if (!firstName || !nickname) {
      showRehashToast({
        message: "نام و نام نمایشی الزامی هستند",
        type: "error",
      });
      return;
    }

    const genderForPayload: string | null =
      !rawGender || rawGender === "none" ? null : rawGender;

    // ✅ PATCH /profile (NOT PUT)
    const body: Record<string, unknown> = {
      firstName,
      lastName: lastName || null,
      nickname,
      gender: genderForPayload,
      birthdate: birthdayRaw ? toYMD(birthdayRaw) : null,
    };

    if (DEBUG) console.log("[SignupPage] PATCH /profile body", body);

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
      console.log("[SignupPage] PATCH /profile resp", {
        ok: res.ok,
        status: res.status,
        errorPayload,
      });

    if (!res.ok) {
      showRehashToast({
        message:
          typeof errorPayload === "string"
            ? errorPayload
            : (errorPayload as any)?.error ||
              (errorPayload as any)?.message ||
              "خطا در به‌روزرسانی پروفایل",
        type: "error",
      });
      return;
    }

    // Refresh local profile view (optional but nice)
    try {
      await fetchProfile();
    } catch {}

    showRehashToast({ message: "پروفایل با موفقیت ذخیره شد", type: "success" });
    router.push("/");
  };

  const avatarSrc =
    avatarPreviewUrl ||
    profile?.avatarUrl ||
    "https://placehold.co/128x128/png?text=%20";

  return (
    <main className="min-h-screen bg-canvas" dir="rtl">
      <RehashAppBar variant="surface" backHref="/login" title="تکمیل پروفایل" />
      <div className="flex justify-center px-4 py-6">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <RehashTitle className="mb-4 text-center text-xl font-semibold">
          تکمیل پروفایل کاربر
        </RehashTitle>

        <RehashDescription className="mb-4 text-center text-sm leading-relaxed">
          لطفا اطلاعات پایه‌ای پروفایل خود را تکمیل نمایید. نام و نام نمایشی
          الزامی و بقیه‌ی فیلدها اختیاری هستند.
        </RehashDescription>

        {/* Profile picture selector */}
        <div className="mb-6 flex flex-col items-center">
          <div className="relative">
            <div className="h-24 w-24 overflow-hidden rounded-full bg-elevated ring-2 ring-gold-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt="avatar"
                className="h-full w-full object-cover"
              />
            </div>

            <RehashButton
              type="button"
              text=""
              customColor="green"
              isFullWidth={false}
              customSize="small"
              isDisabled={isUploadingAvatar || loading}
              onPress={() => setShowProfileActions(true)}
              aria-label="انتخاب تصویر پروفایل"
              className="absolute -bottom-1 -left-1 flex h-9 w-9 min-w-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-md p-0"
              startContent={<Camera className="h-4 w-4" />}
            />
          </div>

          <div className="w-full mt-4">
            <RehashLabel required={false} center>
              تصویر پروفایل (اختیاری)
            </RehashLabel>
          </div>
        </div>

        <div suppressHydrationWarning>
          <RehashForm
            fields={fields}
            formId={formId}
            className="w-full flex flex-col gap-4"
            logOnSubmit
            onSubmit={handleFormSubmit}
          />
          <GenderSelector formId={formId} />
        </div>

        <div className="w-full mt-6">
          <RehashButton
            text={loading ? "..." : "تایید"}
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>

        {/* Hidden inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => pickAvatarFile(e.target.files?.[0])}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pickAvatarFile(e.target.files?.[0])}
        />

        {/* Bottom sheet */}
        {showProfileActions && (
          <div>
            <div
              className="fixed inset-0 bg-navy-950/50 z-40"
              onClick={() => setShowProfileActions(false)}
            />

            <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-elevated p-4 shadow-lg" dir="rtl">
              <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-line" />
              <RehashText className="mb-3 text-center" size="sm" muted>
                انتخاب تصویر پروفایل
              </RehashText>

              <div className="flex flex-col gap-2 text-sm">
                <RehashButton
                  type="button"
                  text={
                    isUploadingAvatar ? "در حال آپلود..." : "باز کردن دوربین"
                  }
                  customColor="white"
                  isBordered
                  customSize="medium"
                  isFullWidth
                  isDisabled={isUploadingAvatar}
                  onPress={() => cameraInputRef.current?.click()}
                />
                <RehashButton
                  type="button"
                  text={
                    isUploadingAvatar ? "در حال آپلود..." : "انتخاب از گالری"
                  }
                  customColor="white"
                  isBordered
                  customSize="medium"
                  isFullWidth
                  isDisabled={isUploadingAvatar}
                  onPress={() => galleryInputRef.current?.click()}
                />
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </main>
  );
}
