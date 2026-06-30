"use client";

import React, { useState } from "react";
import OtpVerification from "@/components/auth/OtpVerification";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

import RehashSubTitle from "@/components/ui/typography/RehashSubTitle";
import RehashText from "@/components/ui/typography/RehashText";

import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

type Step = "request" | "verify" | "reset";

export default function ChangePasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );

  // ------------------ Step 1 Fields ------------------
  const requestFields = [
    {
      name: "identifier",
      label: "ایمیل یا شماره",
      placeholder: "09123456789 یا example@email.com",
      type: "text",
      isRequired: true,
      autoComplete: "email",
      labelPlacement: "outside" as const,
      validationType: "emailOrIranPhone" as const,
      errorMessage: "لطفاً ایمیل یا شماره موبایل را وارد کنید",
      patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
    },
  ];

  const isRequestFilled = !!requestValues.identifier?.trim();

  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = (values.identifier as string) ?? "";
    setIdentifier(input);

    await new Promise((res) => setTimeout(res, 800));

    showRehashToast({
      message: "کد تأیید برای تغییر رمز عبور ارسال شد",
      type: "success",
    });

    setStep("verify");
  };

  // ------------------ Step 2 OTP ------------------

  const handleOtpSubmit = async (otp: string) => {
    showRehashToast({
      message: "کد تأیید شد",
      type: "success",
    });

    // Move to the new password screen
    setStep("reset");
  };

  const handleOtpResend = async () => {
    await new Promise((res) => setTimeout(res, 500));

    showRehashToast({
      message: "کد دوباره ارسال شد",
      type: "info",
    });
  };

  // ------------------ Step 3 New Password Form ------------------

  const resetFields = [
    {
      name: "password",
      label: "رمز عبور جدید",
      placeholder: "حداقل ۸ کاراکتر",
      type: "password",
      isRequired: true,
      errorMessage: "رمز عبور باید حداقل ۸ کاراکتر باشد",
    },
    {
      name: "confirmPassword",
      label: "تکرار رمز عبور جدید",
      placeholder: "رمز عبور را دوباره وارد کنید",
      type: "password",
      isRequired: true,
      errorMessage: "تکرار رمز عبور مطابقت ندارد",
    },
  ];

  const handleResetSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    await new Promise((res) => setTimeout(res, 500));

    showRehashToast({
      message: "رمز عبور با موفقیت تغییر کرد",
      type: "success",
    });
  };

  // ------------------ UI ------------------

  return (
    <div className="flex min-h-screen justify-center bg-canvas px-4 py-6">
      <div className="w-full max-w-md" dir="rtl">
        {/* Back */}
        <div className="mb-4 flex justify-start">
          {step === "request" ? (
            <RehashBackLink href="/profile" />
          ) : (
            <RehashBackButton
              onClick={() => setStep(step === "reset" ? "verify" : "request")}
            />
          )}
        </div>

        {/* STEP 1 — Request */}
        {step === "request" && (
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="mb-4 text-center">
              <RehashSubTitle className="mb-2">تغییر رمز عبور</RehashSubTitle>
              <RehashText className="text-content-muted">
                ایمیل یا شماره موبایل خود را وارد کن تا کد تأیید ارسال شود
              </RehashText>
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
                customColor="green"
                customSize="medium"
                isDisabled={!isRequestFilled}
              />
            </div>
          </div>
        )}

        {/* STEP 2 — OTP */}
        {step === "verify" && (
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="mb-5 text-center">
              <RehashSubTitle className="mb-2">کد تأیید</RehashSubTitle>
              <RehashText className="text-content-muted">
                {`کد ۶ رقمی به ${identifier} ارسال شد`}
              </RehashText>
            </div>
            <OtpVerification
              initialSeconds={60}
              onSubmitOtp={handleOtpSubmit}
              onResend={handleOtpResend}
            />
          </div>
        )}

        {/* STEP 3 — New Password */}
        {step === "reset" && (
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="mb-4 text-center">
              <RehashSubTitle className="mb-2">رمز عبور جدید</RehashSubTitle>
              <RehashText className="text-content-muted">
                رمز عبور جدیدت را وارد کن
              </RehashText>
            </div>

            <RehashForm
              fields={resetFields}
              formId="reset-password-form"
              className="w-full flex flex-col gap-4"
              onSubmit={handleResetSubmit}
            />

            <div className="mt-4">
              <RehashButton
                text="ثبت رمز عبور جدید"
                type="submit"
                form="reset-password-form"
                customColor="green"
                customSize="medium"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
