import RehashForm from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import Link from "next/link";
import React from "react";

const FirstLoginPage = () => {
  const formId = "first-login";
  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold mb-6 text-center">
          تکمیل پروفایل کاربر
        </h1>

        <RehashForm
          formId={formId}
          fields={[
            {
              name: "name",
              label: "نام",
              placeholder: "نام خود را وارد کنید",
              type: "text",
              isRequired: true,
              errorMessage: "لطفا نام خود را وارد کنید",
            },
            {
              name: "lastName",
              label: "نام خانوادگی",
              placeholder: "نام خانوادگی خود را وارد کنید",
              type: "text",
              isRequired: false,
              errorMessage: "لطفا نام خانوادگی خود را وارد کنید",
            },
            {
              name: "nickname",
              label: "نام نمایشی",
              placeholder: "نامی که دیگران در برنامه می‌بینند",
              type: "text",
              isRequired: false,
              errorMessage: "لطفا نام نمایشی خود را وارد کنید",
            },
            {
              name: "nickname",
              label: "نام نمایشی",
              placeholder: "نامی که دیگران در برنامه می‌بینند",
              type: "text",
              isRequired: false,
              errorMessage: "لطفا نام نمایشی خود را وارد کنید",
            },
          ]}
        />

        <div className="w-full max-w-xs mt-4">
          <RehashButton
            text="تایید"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>

        <div className="flex items-center justify-center gap-1 text-sm mt-4">
          <span className="text-gray-700">قبلاً ثبت‌نام کردی؟</span>
          <Link href="/login" className="font-semibold text-green-600">
            ورود
          </Link>
        </div>
      </div>
    </main>
  );
};

export default FirstLoginPage;
