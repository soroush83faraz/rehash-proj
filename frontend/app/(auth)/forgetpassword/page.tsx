"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, KeyRound, ShieldCheck } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import OtpVerification from "@/components/auth/OtpVerification";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type Step = "request" | "verify";

export default function ForgotPasswordPage() {
  const [verificationId, setVerificationId] = useState<string>("");
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");
  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );

  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = String(values.identifier);
    setIdentifier(input);

    const res = await apiFetch("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ identifier: input }),
    });
    const json = await res.json();

    if (!res.ok) {
      showRehashToast({ message: json?.error || "خطا در ارسال کد", type: "error" });
      return;
    }

    setVerificationId(json.verificationId);
    showRehashToast({ message: "کد تأیید فرستادیم", type: "success" });
    setStep("verify");
  };

  const handleResend = async () => {
    if (!verificationId) return;
    const res = await apiFetch("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ verificationId }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ارسال مجدد ناموفق بود",
        type: "error",
      });
      return;
    }
    showRehashToast({ message: "کد جدید فرستادیم", type: "success" });
  };

  const handleOtpSubmit = async (otp: string) => {
    const res = await apiFetch("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ verificationId, code: otp }),
    });
    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "کد وارد شده درست نیست",
        type: "error",
      });
      return;
    }
    setAuth(json.accessToken, json.user);
    showRehashToast({ message: "خوش اومدی!", type: "success" });
    router.push("/");
  };

  if (step === "verify") {
    return (
      <AuthShell
        title="کد تأیید"
        subtitle={`کد ۶ رقمی رو به ${identifier} فرستادیم`}
        icon={<ShieldCheck className="h-10 w-10" strokeWidth={2.2} />}
        onBack={() => setStep("request")}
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
      title="ورود با کد"
      subtitle="ایمیل یا شماره‌ت رو بده، یه کد یک‌بارمصرف برات می‌فرستیم"
      icon={<KeyRound className="h-10 w-10" strokeWidth={2.2} />}
      backHref="/login"
    >
      <RehashForm
        formId="request-otp-form"
        size="lg"
        className="flex w-full flex-col gap-4"
        onSubmit={handleRequestSubmit}
        onValuesChange={setRequestValues}
        initialValues={requestValues}
        fields={[
          {
            name: "identifier",
            label: "ایمیل یا شماره موبایل",
            placeholder: "example@gmail.com یا ۰۹۱۲۳۴۵۶۷۸۹",
            isRequired: true,
            autoComplete: "email",
            validationType: "emailOrIranPhone",
            errorMessage: "لطفاً ایمیل یا شماره موبایل را وارد کنید",
            patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
            startIcon: <AtSign className="h-5 w-5 text-content-muted" />,
          },
        ]}
      />

      <div className="mt-5">
        <RehashButton
          text="ارسال کد"
          customSize="medium"
          type="submit"
          form="request-otp-form"
        />
      </div>
    </AuthShell>
  );
}
