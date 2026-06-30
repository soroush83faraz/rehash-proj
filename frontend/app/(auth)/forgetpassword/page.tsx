"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, KeyRound } from "lucide-react";

import CinematicAuth from "@/components/auth/CinematicAuth";
import { validators } from "@/components/auth/AuthForm";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [verificationId, setVerificationId] = useState("");
  const [identifier, setIdentifier] = useState("");

  const sendOtp = async (values: Record<string, string>) => {
    const res = await apiFetch("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ identifier: values.identifier }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({ message: json?.error || "خطا در ارسال کد", type: "error" });
      return false;
    }
    setVerificationId(json.verificationId);
    setIdentifier(values.identifier);
    showRehashToast({ message: "کد تأیید فرستادیم", type: "success" });
    return true;
  };

  const verify = async (values: Record<string, string>) => {
    const res = await apiFetch("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ verificationId, code: values.otp }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({ message: json?.error || "کد وارد شده درست نیست", type: "error" });
      return false;
    }
    setAuth(json.accessToken, json.user);
    return true;
  };

  const resend = async () => {
    if (!verificationId) return;
    const res = await apiFetch("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ verificationId }),
    });
    if (!res.ok) {
      showRehashToast({ message: "ارسال مجدد ناموفق بود", type: "error" });
      return;
    }
    showRehashToast({ message: "کد جدید فرستادیم", type: "success" });
  };

  return (
    <CinematicAuth
      icon={<KeyRound className="h-10 w-10" strokeWidth={2.2} />}
      backHref="/login"
      successMessage="خوش اومدی!"
      onSuccess={() => router.push("/")}
      steps={[
        {
          kind: "field",
          name: "identifier",
          question: "ورود با کد یک‌بارمصرف",
          hint: "ایمیل یا شماره‌ت رو بده، یه کد برات می‌فرستیم",
          label: "ایمیل یا شماره",
          ltr: true,
          inputMode: "email",
          autoComplete: "username",
          icon: <AtSign className="h-5 w-5" />,
          validate: validators.emailOrPhone,
          submit: sendOtp,
          nextLabel: "ارسال کد",
        },
        {
          kind: "otp",
          name: "otp",
          question: "کد رو وارد کن",
          hint: `کد ۶ رقمی رو به ${identifier} فرستادیم`,
          onResend: resend,
          submit: verify,
          finish: true,
          nextLabel: "ورود",
        },
      ]}
    />
  );
}
