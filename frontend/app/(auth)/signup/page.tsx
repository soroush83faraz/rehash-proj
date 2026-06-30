"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Lock, ShieldCheck, Sparkles } from "lucide-react";

import CinematicAuth from "@/components/auth/CinematicAuth";
import { validators } from "@/components/auth/AuthForm";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

async function deletePendingUser(pendingUserId: string) {
  if (!pendingUserId) return;
  try {
    await apiFetch("/auth/pending-delete", {
      method: "POST",
      body: JSON.stringify({ pendingUserId }),
    });
  } catch {
    // best-effort
  }
}

export default function SignupPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [identifier, setIdentifier] = useState("");
  const [pendingUserId, setPendingUserId] = useState("");

  useEffect(() => {
    return () => {
      if (pendingUserId) void deletePendingUser(pendingUserId);
    };
  }, [pendingUserId]);

  const sendOtp = async (values: Record<string, string>) => {
    const ex = await apiFetch("/auth/check-exist", {
      method: "POST",
      body: JSON.stringify({ identifier: values.email }),
    });
    const exJson = await ex.json();
    if (exJson.status !== "available") {
      showRehashToast({ message: "این ایمیل یا شماره قبلاً ثبت شده", type: "error" });
      return false;
    }
    setIdentifier(values.email);

    const reg = await apiFetch("/auth/pending-register", {
      method: "POST",
      body: JSON.stringify({ identifier: values.email, password: values.password }),
    });
    const regJson = await reg.json();
    if (!reg.ok) {
      showRehashToast({ message: regJson?.error || "خطا در ایجاد حساب", type: "error" });
      return false;
    }
    setPendingUserId(regJson.pendingUserId);

    const sc = await apiFetch("/auth/register/send-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId: regJson.pendingUserId }),
    });
    if (!sc.ok) {
      const j = await sc.json();
      showRehashToast({ message: j?.error || "ارسال کد ناموفق بود", type: "error" });
      return false;
    }
    return true;
  };

  const verify = async (values: Record<string, string>) => {
    const res = await apiFetch("/auth/register/verify-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId, code: values.otp }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({ message: json?.error || "کد وارد شده درست نیست", type: "error" });
      return false;
    }
    setPendingUserId("");
    setAuth(json.accessToken, json.user);
    return true;
  };

  const resend = async () => {
    const res = await apiFetch("/auth/register/send-code", {
      method: "POST",
      body: JSON.stringify({ pendingUserId }),
    });
    if (!res.ok) {
      showRehashToast({ message: "ارسال کد ناموفق بود", type: "error" });
      return;
    }
    showRehashToast({ message: "کد جدید فرستادیم", type: "success" });
  };

  return (
    <CinematicAuth
      icon={<Sparkles className="h-10 w-10" strokeWidth={2.2} />}
      backHref="/welcome"
      successMessage="حسابت ساخته شد!"
      onSuccess={() => router.push("/profile/first-login")}
      footer={
        <span className="text-sm text-white/70">
          قبلاً حساب داری؟{" "}
          <Link href="/login" className="font-semibold text-gold-400 hover:opacity-80">
            وارد شو
          </Link>
        </span>
      }
      steps={[
        {
          kind: "field",
          name: "email",
          question: "بیا آشنا شیم",
          hint: "ایمیل یا شماره موبایلت رو وارد کن",
          label: "ایمیل یا شماره",
          ltr: true,
          inputMode: "email",
          autoComplete: "username",
          icon: <AtSign className="h-5 w-5" />,
          validate: validators.emailOrPhone,
        },
        {
          kind: "field",
          name: "password",
          question: "یه رمز قوی بساز",
          hint: "حداقل ۸ کاراکتر — هرچی قوی‌تر بهتر",
          label: "رمز عبور",
          type: "password",
          autoComplete: "new-password",
          icon: <Lock className="h-5 w-5" />,
          validate: validators.password,
          strengthMeter: true,
        },
        {
          kind: "field",
          name: "confirmPassword",
          question: "یه بار دیگه رمز رو بزن",
          hint: "فقط برای اطمینان",
          label: "تکرار رمز عبور",
          type: "password",
          autoComplete: "new-password",
          icon: <ShieldCheck className="h-5 w-5" />,
          validate: validators.match("password"),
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
          nextLabel: "بزن بریم!",
        },
      ]}
    />
  );
}
