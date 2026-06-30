"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Lock, ShieldCheck } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import OtpVerification from "@/components/auth/OtpVerification";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

// 🔹 helper to delete a pending user
async function deletePendingUser(pendingUserId: string) {
  if (!pendingUserId) return;
  try {
    await apiFetch("/auth/pending-delete", {
      method: "POST",
      body: JSON.stringify({ pendingUserId }),
    });
  } catch {
    // best-effort cleanup
  }
}

export default function Signup() {
  const [step, setStep] = useState<"form" | "verify">("form");
  const [identifier, setIdentifier] = useState<string>("");
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [pendingUserId, setPendingUserId] = useState<string>("");

  const formId = "signup-form";
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  // 🔒 delete pending user if the page unmounts while still pending
  useEffect(() => {
    return () => {
      if (pendingUserId) void deletePendingUser(pendingUserId);
    };
  }, [pendingUserId]);

  // 🔙 back from verify → form: also delete pending user
  const handleBackToForm = () => {
    if (pendingUserId) {
      void deletePendingUser(pendingUserId);
      setPendingUserId("");
    }
    setStep("form");
  };

  const handleSubmit = async (values: Record<string, FormDataEntryValue>) => {
    // 1) availability
    const existingRes = await apiFetch("/auth/check-exist", {
      method: "POST",
      body: JSON.stringify({ identifier: values.email }),
    });
    const existingData = await existingRes.json();

    if (existingData.status !== "available") {
      showRehashToast({
        message: "این ایمیل یا شماره قبلاً ثبت شده",
        type: "error",
      });
      return;
    }

    setIdentifier(values.email as string);

    // 2) create pending user
    const sendCodeRes = await apiFetch("/auth/pending-register", {
      method: "POST",
      body: JSON.stringify({
        identifier: values.email,
        password: values.password,
      }),
    });
    const sendCodeJson = await sendCodeRes.json();

    if (!sendCodeRes.ok) {
      showRehashToast({
        message: sendCodeJson?.error || "خطا در ایجاد حساب",
        type: "error",
      });
      return;
    }

    setPendingUserId(sendCodeJson.pendingUserId);

    // 3) send OTP
    const otpRes = await apiFetch("/auth/register/send-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId: sendCodeJson.pendingUserId }),
    });
    const otpJson = await otpRes.json();

    if (!otpRes.ok) {
      showRehashToast({
        message: otpJson?.error || "ارسال کد ناموفق بود",
        type: "error",
      });
      return;
    }

    setStep("verify");
  };

  const handleResend = async () => {
    const res = await apiFetch("/auth/register/send-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ارسال کد ناموفق بود",
        type: "error",
      });
      return;
    }
    showRehashToast({ message: "کد جدید فرستادیم", type: "success" });
  };

  const handleOtpSubmit = async (otp: string) => {
    const res = await apiFetch("/auth/register/verify-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId, code: otp }),
    });
    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "کد وارد شده درست نیست",
        type: "error",
      });
      return;
    }

    setPendingUserId(""); // verified → no longer pending
    setAuth(json.accessToken, json.user);
    showRehashToast({ message: "حسابت ساخته شد 🎉", type: "success" });
    router.push("/profile/first-login");
  };

  if (step === "verify") {
    return (
      <AuthShell
        title="کد تأیید"
        subtitle={`کد ۶ رقمی رو به ${identifier} فرستادیم`}
        icon={<ShieldCheck className="h-10 w-10" strokeWidth={2.2} />}
        onBack={handleBackToForm}
      >
        <OtpVerification
          initialSeconds={60}
          onSubmitOtp={handleOtpSubmit}
          onResend={handleResend}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="بزن بریم بسازیم!"
      subtitle="یه حساب بساز و وارد ماجرا شو — چند ثانیه بیشتر نیست"
      backHref="/welcome"
    >
      <RehashForm
        formId={formId}
        size="lg"
        className="flex w-full flex-col gap-4"
        onSubmit={handleSubmit}
        onValuesChange={setFormValues}
        initialValues={formValues}
        fields={[
          {
            name: "email",
            label: "ایمیل یا شماره موبایل",
            placeholder: "example@gmail.com یا ۰۹۱۲۳۴۵۶۷۸۹",
            type: "text",
            isRequired: true,
            validationType: "emailOrIranPhone",
            patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
            errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
            startIcon: <AtSign className="h-5 w-5 text-content-muted" />,
          },
          {
            name: "password",
            label: "رمز عبور",
            placeholder: "حداقل ۸ کاراکتر",
            type: "password",
            isRequired: true,
            errorMessage: "رمز عبور را درست وارد کنید",
            startIcon: <Lock className="h-5 w-5 text-content-muted" />,
          },
          {
            name: "confirmPassword",
            label: "تکرار رمز عبور",
            placeholder: "رمزت رو دوباره بنویس",
            type: "password",
            isRequired: true,
            errorMessage: "رمز عبور را تکرار کنید",
            startIcon: <ShieldCheck className="h-5 w-5 text-content-muted" />,
          },
        ]}
      />

      <div className="mt-5">
        <RehashButton
          text="ساخت حساب"
          customSize="medium"
          type="submit"
          form={formId}
        />
      </div>

      <div className="mt-5 flex items-center justify-center gap-1 text-sm text-content-muted">
        قبلاً حساب داری؟
        <Link
          href="/login"
          className="font-semibold text-navy-700 hover:opacity-80 dark:text-gold-400"
        >
          وارد شو
        </Link>
      </div>
    </AuthShell>
  );
}
