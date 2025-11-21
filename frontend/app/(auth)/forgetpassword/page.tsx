"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import RehashForm from "@/components/forms/rehashform";
import { showRehashToast } from "@/components/ui/customizedUIs/rehashToast";

type Step = "request" | "verify";

const formatTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`; // e.g. 1:59
};

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  // track form values for disabling buttons
  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );
  const [verifyValues, setVerifyValues] = useState<Record<string, string>>({});

  // resend timer (2 minutes)
  const [secondsLeft, setSecondsLeft] = useState(60);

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

  const verifyFields = [
    {
      name: "otp",
      placeholder: "مثال 123456",
      isRequired: true,
      type: "text",
      labelPlacement: "outside" as const,
      errorMessage: "لطفاً کد تأیید را وارد کنید",
    },
  ];

  // when user submits phone/email
  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = (values.identifier as string) ?? "";
    setIdentifier(input);

    // mock API call
    await new Promise((res) => setTimeout(res, 800));

    showRehashToast({
      message: "کد تأیید برایت ارسال شد",
      type: "success",
    });

    setStep("verify");
    setSecondsLeft(60); // start 2-minute timer when entering verify step
  };

  // when user submits OTP
  const handleVerifySubmit = (values: Record<string, FormDataEntryValue>) => {
    const otp = (values.otp as string) ?? "";

    // if (otp === "1234") {
    //   alert("کد تایید شد! (اینجا باید به صفحه‌ی تنظیم رمز جدید ریدایرکت کنید)");
    //   // router.push("/reset-password");
    // } else {
    //   alert("کد وارد شده اشتباه است");
    // }
  };

  // countdown effect for resend timer
  useEffect(() => {
    if (step !== "verify") return;

    if (secondsLeft === 0) return; // avoid running when expired

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, secondsLeft]); // ✅ add secondsLeft

  // resend handler
  const handleResend = async () => {
    if (secondsLeft > 0) return; // guard

    // mock API call to resend OTP
    await new Promise((res) => setTimeout(res, 500));

    setSecondsLeft(60); // restart timer

    showRehashToast({
      message: "کد دوباره ارسال شد",
      type: "info",
    });
  };

  // enable buttons only when input has value
  const isRequestFilled = !!requestValues.identifier?.trim();
  const isVerifyFilled = !!verifyValues.otp?.trim();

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

        {/* --- STEP 2: Verify OTP --- */}
        {step === "verify" && (
          <>
            <div className="mb-4 text-start">
              <h2 className="mb-2 text-3xl font-extrabold">کد تأیید</h2>
              <p className="text-gray-600">کد برایت ارسال شد</p>
            </div>

            <RehashForm
              fields={verifyFields}
              formId="verify-otp-form"
              className="w-full flex flex-col gap-4"
              onSubmit={handleVerifySubmit}
              onValuesChange={setVerifyValues}
            />

            {/* resend + timer row (like the screenshot) */}
            <div className="mt-2 flex justify-between text-sm text-gray-500 px-1">
              <button
                type="button"
                onClick={handleResend}
                disabled={secondsLeft > 0}
                className={
                  secondsLeft > 0
                    ? "cursor-not-allowed text-gray-400"
                    : "text-green-600 hover:text-green-700"
                }
              >
                ارسال مجدد
              </button>
              <span dir="ltr">{formatTime(secondsLeft)}</span>
            </div>

            <div className="mt-6">
              <RehashButton
                text="ادامه"
                type="submit"
                form="verify-otp-form"
                customSize="medium"
                isDisabled={!isVerifyFilled}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
