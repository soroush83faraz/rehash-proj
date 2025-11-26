"use client";

import { useState } from "react";
import RehashForm, { FieldConfig } from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import GenderSelector from "../components/genderselector";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashDescription from "@/components/ui/typography/RehashDescription";
import RehashLabel from "@/components/ui/typography/RehashLabel";
import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { useRouter } from "next/navigation";

export default function SignupForm() {
  const formId = "signup-form";
  const router = useRouter();
  const [showProfileActions, setShowProfileActions] = useState(false);

  const fields: FieldConfig[] = [
    {
      kind: "input",
      name: "firstName",
      label: "نام",
      placeholder: "نام خود را وارد کنید",
      type: "text",
      isRequired: true,
      autoComplete: "name",
      errorMessage: "نام الزامی است",
    },
    {
      kind: "input",
      name: "lastName",
      label: "نام حانوادگی (اختیاری)",
      placeholder: "در صورت تمایل وارد کنید",
      type: "text",
      isRequired: true,
      autoComplete: "family-name",
      errorMessage: "نام خانوادگی الزامی است",
    },
    {
      kind: "input",
      name: "nickname",
      label: "نام نمایشی",
      placeholder: "نامی که دیگران در برنامه مشاهده میکنند",
      type: "text",
      isRequired: true,
      autoComplete: "name",
      errorMessage: "نام الزامی است",
    },
    {
      kind: "datePicker",
      name: "birthday",
      label: "تاریخ تولد (اختیاری)",
      variant: "bordered",
      color: "success",
      isRequired: false,
    },
  ];

  const handleFormSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    console.log(values);
    const firstName = String(values.firstName || "").trim();
    const lastName = String(values.lastName || "").trim();
    const nickname = String(values.nickname || "").trim();
    const gender = String(values.gender || "").trim();
    const birthday = values.birthday ? String(values.birthday) : undefined;

    if (!firstName || !nickname) {
      showRehashToast({
        message: "نام و نام نمایشی الزامی هستند",
        type: "error",
      });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      firstName,
      lastName: lastName || null,
      nickname,
      // اگر gender را از GenderSelector در state نگه می‌داری، اینجا اضافه‌اش کن:
      gender,
      birthdate: birthday || null,
    };

    const res = await apiFetch("/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "خطا در به‌روزرسانی پروفایل",
        type: "error",
      });
      return;
    }

    showRehashToast({
      message: "پروفایل با موفقیت ذخیره شد",
      type: "success",
    });

    router.push("/"); // بعد از تکمیل پروفایل
  };

  return (
    <main>
      <div className="w-full max-w-sm rounded-2xl p-6">
        <RehashBackLink href="/login" />
        <RehashTitle className="mb-4 text-center text-xl font-semibold">
          تکمیل پروفایل کاربر
        </RehashTitle>

        <RehashDescription className="mb-4 text-center text-sm leading-relaxed">
          لطفا اطلاعات پایه‌ای پروفایل خود را تکمیل نمایید. نام و نام نمایشی
          الزامی و بقیه‌ی فیلدها اختیاری هستند.
        </RehashDescription>

        {/* Profile picture selector */}
        <div className="mb-6 flex flex-col items-center">
          {/* Avatar + camera button */}
          <div className="relative">
            {/* Round avatar placeholder */}
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-200 text-gray-500 text-3xl">
              🙂
            </div>

            {/* Camera button bottom-left (icon-only) */}
            <RehashButton
              type="button"
              text=""
              customColor="green"
              isFullWidth={false}
              customSize="small"
              onPress={() => setShowProfileActions(true)}
              className="absolute -bottom-1 -left-1 flex h-8 w-8 min-w-0 items-center justify-center rounded-full bg-white shadow-md border border-gray-200 p-0"
              startContent={
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
              }
            />
          </div>
          {/* Label */}
          <div className="w-full mt-4">
            <RehashLabel required={false} center={true}>
              تصویر پروفایل (اختیاری)
            </RehashLabel>
          </div>
        </div>

        <div suppressHydrationWarning>
          <RehashForm
            fields={fields}
            formId={formId}
            className="w-full flex flex-col gap-4"
            logOnSubmit
            onSubmit={handleFormSubmit}
          />

          <GenderSelector formId={formId} />
        </div>

        <div className="w-full mt-6">
          <RehashButton
            text="تایید"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>

        {/* Bottom sheet / toast from below */}
        {showProfileActions && (
          <div>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/40 z-40"
              onClick={() => setShowProfileActions(false)}
            />

            {/* Panel from bottom */}
            <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-white p-4 shadow-lg">
              <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-gray-300" />
              <RehashText className="mb-3 text-center" size="sm" muted>
                انتخاب تصویر پروفایل
              </RehashText>

              <div className="flex flex-col gap-2 text-sm">
                <RehashButton
                  type="button"
                  text="باز کردن دوربین"
                  customColor="white"
                  isBordered
                  customSize="medium"
                  isFullWidth
                  onPress={() => {
                    // will be wired later
                  }}
                />
                <RehashButton
                  type="button"
                  text="انتخاب از گالری"
                  customColor="white"
                  isBordered
                  customSize="medium"
                  isFullWidth
                  onPress={() => {
                    // will be wired later
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
