"use client";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import Link from "next/link";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

export default function Signup() {
  const formId = "signup-form";

  const handleSubmit = async (values: Record<string, FormDataEntryValue>) => {
    // values مثلاً همچین چیزی می‌شه:
    // { email: "a@b.com", password: "12345678", confirmPassword: "12345678", birthDate: "2025-01-01" }
    // console.log(values)
    const existingRes = await fetch("http://localhost:3004/auth/check-exist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ identifier: values.email }),
    });
    const existingData = await existingRes.json();
    console.log(existingData);
    if (existingData.status !== "available") {
      showRehashToast({
        message: "شماره یا ایمیل در دسترس نیست",
        type: "error",
      });
      return;
    }
    const sendCodeRes = await fetch(
      "http://localhost:3004/auth/pending-register",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier: values.email,
          password: values.password,
        }),
      }
    );
    const sendCodeJson = await sendCodeRes.json();
    console.log(sendCodeJson)
    // اگر مطمئنی همه‌چی string هست:
    // const body = Object.fromEntries(
    //   Object.entries(values).map(([key, value]) => [key, String(value)])
    // );

    // اگر لازم داری بعضیا رو تبدیل کنی (مثلاً تاریخ):
    // body.birthDate = new Date(body.birthDate).toISOString();

    // const res = await fetch("/api/auth/signup", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //   },
    //   body: JSON.stringify(body),
    // });

    // if (!res.ok) {
    //   // هندل ارور
    //   console.error("Signup failed");
    //   return;
    // }

    // const json = await res.json();
    // console.log("Signup success:", json);
  };

  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <RehashTitle className="mb-6 text-center">
          ثبت نام در Rehash
        </RehashTitle>

        <RehashForm
          onSubmit={handleSubmit}
          formId={formId}
          // logOnSubmit
          fields={[
            {
              name: "email",
              label: "ایمیل یا شماره",
              placeholder: "09123456789 یا example@gmail.com",
              type: "text",
              isRequired: true,
              errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
            },
            {
              name: "password",
              label: "رمز عبور",
              placeholder: "حداقل ۸ کاراکتر",
              type: "password",
              isRequired: true,
              errorMessage: "رمز عبور را درست وارد کنید",
            },
            {
              name: "confirmPassword",
              label: "تکرار رمز عبور",
              placeholder: "رمز خود را تکرار کنید",
              type: "password",
              isRequired: true,
              errorMessage: "رمز عبور را تکرار کنید",
            },
          ]}
        />

        <div className="w-full max-w-xs mt-4">
          <RehashButton
            text="ثبت نام"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>

        <div className="flex items-center justify-center gap-1 text-sm mt-4">
          <RehashText className="text-gray-700">قبلاً ثبت‌نام کردی؟</RehashText>
          <Link href="/login" className="font-semibold text-green-600">
            ورود
          </Link>
        </div>
      </div>
    </main>
  );
}
