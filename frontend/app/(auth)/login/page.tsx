"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Lock } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import AuthForm, { validators } from "@/components/auth/AuthForm";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

const Login = () => {
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const handleLogin = async (values: Record<string, string>) => {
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
    showRehashToast({ message: "خوش برگشتی!", type: "success" });
    router.push("/");
  };

  return (
    <AuthShell
      title="دوباره خوش برگشتی!"
      subtitle="وارد شو و کارِت رو از همون‌جا که بودی ادامه بده"
      backHref="/welcome"
    >
      <AuthForm
        submitLabel="ورود"
        onSubmit={handleLogin}
        fields={[
          {
            name: "email",
            label: "ایمیل یا شماره موبایل",
            ltr: true,
            inputMode: "email",
            autoComplete: "username",
            icon: <AtSign className="h-5 w-5" />,
            validate: validators.emailOrPhone,
          },
          {
            name: "password",
            label: "رمز عبور",
            type: "password",
            autoComplete: "current-password",
            icon: <Lock className="h-5 w-5" />,
            validate: validators.password,
          },
        ]}
        aboveButton={
          <div className="-mt-1 text-right">
            <Link
              href="/forgetpassword"
              className="text-sm font-semibold text-navy-700 hover:opacity-80 dark:text-gold-400"
            >
              رمزت رو یادت رفته؟
            </Link>
          </div>
        }
        footer={
          <div className="mt-4 flex items-center justify-center gap-1 text-sm text-content-muted">
            حساب نداری؟
            <Link
              href="/signup"
              className="font-semibold text-navy-700 hover:opacity-80 dark:text-gold-400"
            >
              همین حالا بساز
            </Link>
          </div>
        }
      />
    </AuthShell>
  );
};

export default Login;
