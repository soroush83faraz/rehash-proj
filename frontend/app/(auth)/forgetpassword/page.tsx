"use client";

import React, { useState } from "react";
import Link from "next/link";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import RehashForm from "@/components/forms/rehashform";
import { showRehashToast } from "@/components/ui/customizedUIs/rehashToast";
import OtpVerification from "@/components/auth/OtpVerification";

type Step = "request" | "verify";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  // track form values for disabling buttons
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

  // when user submits phone/email
  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = (values.identifier as string) ?? "";
    setIdentifier(input);

    // mock API call – send OTP here
    await new Promise((res) => setTimeout(res, 800));

    showRehashToast({
      message: "کد تأیید برایت ارسال شد",
      type: "success",
    });

    setStep("verify");
  };

  // when user submits OTP (from OtpVerification)
  const handleOtpSubmit = async (otp: string) => {
    // Here you would call your backend to verify OTP for `identifier`
    // Example:
    // await api.verifyForgotPasswordOtp({ identifier, otp });

    showRehashToast({
      message: "کد تأیید شد ",
      type: "success",
    });
  };

  // enable button only when identifier has value
  const isRequestFilled = !!requestValues.identifier?.trim();

  return (
    <div className="flex min-h-screen justify-center items-start px-4 pt-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6" dir="rtl">
        {/* 🔙 Back link */}
        <div className="mb-4 flex justify-start">
          {step === "request" ? (
            // first state → go back to /login
            <Link
              href="/login"
              className="text-sm text-gray-500 hover:opacity-70"
            >
              &lt; بازگشت
            </Link>
          ) : (
            // verify state → go back to first state
            <button
              type="button"
              onClick={() => setStep("request")}
              className="text-sm text-gray-500 hover:opacity-70"
            >
              &lt; بازگشت
            </button>
          )}
        </div>

        {/* --- STEP 1: Request OTP --- */}
        {step === "request" && (
          <>
            <div className="mb-4 text-center">
              <h2 className="mb-2 text-2xl font-bold">فراموشی رمز عبور</h2>
              <p className="text-gray-600">
                ایمیل یا شماره موبایل خود را وارد کنید
              </p>
            </div>

            <RehashForm
              fields={requestFields}
              formId="request-otp-form"
              className="w-full flex flex-col gap-4"
              onSubmit={handleRequestSubmit}
              onValuesChange={setRequestValues}
              initialValues={requestValues}
            />

            <div className="mt-4">
              <RehashButton
                text="ارسال"
                type="submit"
                form="request-otp-form"
                customSize="medium"
                isDisabled={!isRequestFilled}
              />
            </div>
          </>
        )}

        {/* --- STEP 2: Verify OTP (reusable component) --- */}
        {step === "verify" && (
          <OtpVerification
            title="کد تأیید"
            subtitle="کد برایت ارسال شد"
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
          />
        )}
      </div>
    </div>
  );
}
