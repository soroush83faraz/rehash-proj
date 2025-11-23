// SignupForm.tsx
"use client";

import React, { useState } from "react";
import RehashForm, { FieldConfig } from "@/components/forms/rehashform";

export default function SignupForm() {
  const [liveValues, setLiveValues] = useState<Record<string, string>>({});

  const fields: FieldConfig[] = [
    {
      kind: "input",
      name: "email",
      label: "ایمیل",
      placeholder: "ایمیل خود را وارد کنید",
      type: "email",
      isRequired: true,
      autoComplete: "email",
      errorMessage: "ایمیل الزامی است",
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      patternErrorMessage: "فرمت ایمیل صحیح نیست",
    },
    {
      kind: "input",
      name: "password",
      label: "رمز عبور",
      placeholder: "حداقل ۸ کاراکتر",
      type: "password",
      isRequired: true,
      autoComplete: "new-password",
      errorMessage: "رمز عبور الزامی است",
    },
    {
      kind: "input",
      name: "confirmPassword",
      label: "تکرار رمز عبور",
      placeholder: "رمز عبور را دوباره وارد کنید",
      type: "password",
      isRequired: true,
      autoComplete: "new-password",
      errorMessage: "تکرار رمز عبور الزامی است",
    },
  {
    kind: "datePicker",
    name: "birthday",
    label: "تاریخ تولد",
    variant: "bordered",
    color: "success",
    isRequired: true,
  },
    {
      kind: "input",
      name: "phone",
      label: "شماره موبایل",
      placeholder: "09123456789",
      type: "tel",
      pattern: /^09\d{9}$/,
      patternErrorMessage: "فرمت شماره موبایل صحیح نیست",
    },
  ];

  const handleSubmit = (data: Record<string, FormDataEntryValue>) => {
    // اینجا همه‌چیز رو داری: email, password, birthday, phone, ...
    console.log("SUBMIT DATA:", data);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm rounded-2xl  p-6 ">
        <h1 className="mb-4 text-center text-xl font-semibold">
          فرم ثبت‌نام
        </h1>

        <RehashForm
          fields={fields}
          onSubmit={handleSubmit}
          onValuesChange={setLiveValues}
          formId="signup-form"
          className="w-full flex flex-col gap-4"
        />
      </div>
    </div>
  );
}
