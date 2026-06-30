"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, KeyRound, ShieldCheck } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import AuthForm, { validators } from "@/components/auth/AuthForm";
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

  const handleRequestSubmit = async (values: Record<string, string>) => {
    const input = values.identifier;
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
      showRehashToast({ message: json?.error || "کد وارد شده درست نیست", type: "error" });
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
      <AuthForm
        submitLabel="ارسال کد"
        onSubmit={handleRequestSubmit}
        fields={[
          {
            name: "identifier",
            label: "ایمیل یا شماره موبایل",
            ltr: true,
            inputMode: "email",
            autoComplete: "username",
            icon: <AtSign className="h-5 w-5" />,
            validate: validators.emailOrPhone,
          },
        ]}
      />
    </AuthShell>
  );
}
