"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Lock, MapPin } from "lucide-react";

import CinematicAuth from "@/components/auth/CinematicAuth";
import { validators } from "@/components/auth/AuthForm";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

export default function LoginPage() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const submitLogin = async (values: Record<string, string>) => {
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: values.email,
        password: values.password,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showRehashToast({ message: json?.error || "ورود ناموفق بود", type: "error" });
      return false;
    }
    setAuth(json.accessToken, json.user);
    return true;
  };

  return (
    <CinematicAuth
      icon={<MapPin className="h-10 w-10" strokeWidth={2.4} />}
      backHref="/welcome"
      successMessage="خوش برگشتی!"
      onSuccess={() => router.push("/")}
      footer={
        <span className="text-sm text-white/70">
          حساب نداری؟{" "}
          <Link href="/signup" className="font-semibold text-gold-400 hover:opacity-80">
            بسازش
          </Link>
        </span>
      }
      steps={[
        {
          kind: "field",
          name: "email",
          question: "بزن شروع کنیم",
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
          question: "رمزت رو بزن",
          hint: "همون رمزی که موقع ثبت‌نام انتخاب کردی",
          label: "رمز عبور",
          type: "password",
          autoComplete: "current-password",
          icon: <Lock className="h-5 w-5" />,
          validate: validators.password,
          submit: submitLogin,
          finish: true,
          nextLabel: "ورود",
        },
      ]}
    />
  );
}
