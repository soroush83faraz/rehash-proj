"use client";
import RehashForm from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import { Calendar, Radio, RadioGroup } from "@heroui/react";
import Link from "next/link";
import { I18nProvider } from "@react-aria/i18n";
import { GenderRadio } from "@/components/forms/RehashGenderRadio";

const FirstLoginPage = () => {
  const formId = "first-login";
  return (
    <main>
      <div className="min-h-screen  px-4">
        <h1 className="text-2xl font-bold mb-6 text-center">
          تکمیل پروفایل کاربر
        </h1>

        <div className="flex flex-col items-center">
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
            ]}
          />
        </div>

        <div className="flex flex-col gap-3 mt-4">
          <span className="text-sm">تاریخ تولد</span>
          <I18nProvider locale="fa-IR-u-ca-persian">
            <Calendar
              showMonthAndYearPickers
              color="success"
              aria-label="Date (Persian Calendar)"
            />
          </I18nProvider>
        </div>
        <div className="flex justify-center mt-3">
          <RadioGroup
            classNames={{
              wrapper: "gap-6 mr-2",
              base: "gap-3 w-80",
              label: "text-black text-sm",
            }}
            orientation="horizontal"
            label="جنسیت"
          >
            <GenderRadio value="مرد">مرد</GenderRadio>
            <GenderRadio value="زن">زن</GenderRadio>
          </RadioGroup>
        </div>
        <div className="w-full max-w-xs mx-auto mt-4">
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
