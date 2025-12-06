"use client";

import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import Link from "next/link";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";

import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";

const Login = () => {
  const formId = "login-form";
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();
  const handleLogin = async (values: Record<string, FormDataEntryValue>) => {
    const identifier = values.email;
    const password = values.password;
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier,
        password,
      }),
    });
    // const res = await fetch("http://localhost:3004/auth/login", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //   },
    //   body: JSON.stringify({
    //     identifier,
    //     password,
    //   }),
    // });

    const json = await res.json();
    console.log(json);

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ورود ناموفق بود",
        type: "error",
      });
      return;
    }
    setAuth(json.accessToken, json.user);
    // console.log("setAuth", json.accessToken, json.user);
    // console.log("useAuthStore", useAuthStore.getState());
    showRehashToast({
      message: "ورود موفق",
      type: "success",
    });
    router.push("/");
  };

  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <RehashTitle className="mb-6 text-center">ورود به Rehash</RehashTitle>

        <RehashForm
          formId={formId}
          logOnSubmit
          onSubmit={handleLogin}
          fields={[
            {
              name: "email",
              label: "ایمیل یا شماره",
              placeholder: "09123456789 یا example@gmail.com",
              type: "text",
              isRequired: true,
              validationType: "emailOrIranPhone",
              patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
              errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
              labelPlacement: "outside",
            },
            {
              name: "password",
              label: "رمز عبور",
              placeholder: "حداقل ۸ کاراکتر",
              type: "password",
              isRequired: true,
              errorMessage: "رمز عبور را درست وارد کنید",
            },
          ]}
        />

        <div className="w-full max-w-xs mt-2 text-right">
          <Link
            href="/forgetpassword"
            className="font-semibold text-green-600 text-sm"
          >
            رمزت رو فراموش کردی؟
          </Link>
        </div>

        <div className="w-full max-w-xs mt-3">
          <RehashButton
            text="ورود"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>

        <div className="flex items-center justify-center gap-1 text-sm mt-4">
          <RehashText>حساب کاربری نداری؟</RehashText>
          <Link href="/signup" className="font-semibold text-green-600">
            ثبت نام
          </Link>
        </div>
      </div>
    </main>
  );
};

export default Login;
