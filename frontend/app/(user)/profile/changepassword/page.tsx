"use client";

import React, { useState } from "react";
import Link from "next/link";
import OtpVerification from "@/components/auth/OtpVerification";
import RehashForm from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import { showRehashToast } from "@/components/ui/customizedUIs/rehashToast";

type Step = "request" | "verify";

export default function ChangePasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );

  // Simple email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Iranian mobile: 09XXXXXXXXX or +989XXXXXXXXX
  const iranPhoneRegex = /^(?:\+98|0)?9\d{9}$/;

  // Combined: email OR phone
  const identifierRegex = new RegExp(
    `(${emailRegex.source})|(${iranPhoneRegex.source})`
  );

  const requestFields = [
    {
      name: "identifier",
      label: "ایمیل یا شماره",
      placeholder: "09123456789 یا example@email.com",
      isRequired: true,
      autoComplete: "email",
      labelPlacement: "outside" as const,
      errorMessage: "لطفاً ایمیل یا شماره موبایل را وارد کنید",
      pattern: identifierRegex,
      patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
    },
  ];

  // Step 1: user submits email/phone
  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = (values.identifier as string) ?? "";
    setIdentifier(input);

    // mock API call – send OTP for change-password
    await new Promise((res) => setTimeout(res, 800));

    showRehashToast({
      message: "کد تأیید برای تغییر رمز عبور ارسال شد",
      type: "success",
    });

    setStep("verify");
  };

  // Step 2: user submits OTP
  const handleOtpSubmit = async (otp: string) => {
    // Here you verify OTP with backend using `identifier` and `otp`
    // await api.verifyChangePasswordOtp({ identifier, otp });

    showRehashToast({
      message: "کد تأیید شد",
      type: "success",
    });

    // Example: redirect to actual change-password form page
    // router.push("/profile/change-password/new");
    // or "/reset-password", etc.
  };

  const isRequestFilled = !!requestValues.identifier?.trim();

  return (
    <div className="flex min-h-screen justify-center items-start px-4 pt-10">
      <div className="w-full max-w-md rounded-2xl p-6" dir="rtl">
        {/* 🔙 Back */}
        <div className="mb-4 flex justify-start">
          {step === "request" ? (
            <Link
              href="/profile"
              className="text-sm text-gray-500 hover:opacity-70"
            >
              &lt; بازگشت
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStep("request")}
              className="text-sm text-gray-500 hover:opacity-70"
            >
              &lt; بازگشت
            </button>
          )}
        </div>

        {/* STEP 1: Enter email/phone */}
        {step === "request" && (
          <>
            <div className="mb-4 text-center">
              <h2 className="mb-2 text-2xl font-bold">تغییر رمز عبور</h2>
              <p className="text-gray-600">
                ایمیل یا شماره موبایل خود را وارد کن تا کد تأیید ارسال شود
              </p>
            </div>

            <RehashForm
              fields={requestFields}
              formId="change-password-request-form"
              className="w-full flex flex-col gap-4"
              onSubmit={handleRequestSubmit}
              onValuesChange={setRequestValues}
              initialValues={requestValues}
            />

            <div className="mt-4">
              <RehashButton
                text="ارسال کد تأیید"
                type="submit"
                form="change-password-request-form"
                customSize="medium"
                isDisabled={!isRequestFilled}
              />
            </div>
          </>
        )}

        {/* STEP 2: OTP verification (reusing the component) */}
        {step === "verify" && (
          <OtpVerification
            title="کد تأیید"
            subtitle={`کد برای ${identifier} ارسال شد`}
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
          />
        )}
      </div>
    </div>
  );
}
