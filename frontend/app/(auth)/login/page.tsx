"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Lock } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

const Login = () => {
  const formId = "login-form";
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const handleLogin = async (values: Record<string, FormDataEntryValue>) => {
    const identifier = values.email;
    const password = values.password;
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ورود ناموفق بود",
        type: "error",
      });
      return;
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
      <RehashForm
        formId={formId}
        size="lg"
        className="flex w-full flex-col gap-4"
        onSubmit={handleLogin}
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
        ]}
      />

      <div className="mt-2 text-right">
        <Link
          href="/forgetpassword"
          className="text-sm font-semibold text-navy-700 hover:opacity-80 dark:text-gold-400"
        >
          رمزت رو یادت رفته؟
        </Link>
      </div>

      <div className="mt-5">
        <RehashButton text="ورود" customSize="medium" type="submit" form={formId} />
      </div>

      <div className="mt-5 flex items-center justify-center gap-1 text-sm text-content-muted">
        حساب نداری؟
        <Link
          href="/signup"
          className="font-semibold text-navy-700 hover:opacity-80 dark:text-gold-400"
        >
          همین حالا بساز
        </Link>
      </div>
    </AuthShell>
  );
};

export default Login;
