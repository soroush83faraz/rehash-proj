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
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";

type Step = "request" | "verify";

export default function ChangePasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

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

  const handleOtpSubmit = async (otp: string) => {
    showRehashToast({
      message: "کد تأیید شد",
      type: "success",
    });
  };

  // 🔹 page-specific resend handler
  const handleOtpResend = async () => {
    // mock API call – replace with real change-password resend using `identifier`
    await new Promise((res) => setTimeout(res, 500));

    showRehashToast({
      message: "کد دوباره ارسال شد",
      type: "info",
    });
  };

  const isRequestFilled = !!requestValues.identifier?.trim();

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-md rounded-2xl" dir="rtl">
        {/* 🔙 Back */}
        <div className="mb-4 flex justify-start">
          {step === "request" ? (
            <RehashBackLink href="/profile" />
          ) : (
            <RehashBackButton onClick={() => setStep("request")} />
          )}
        </div>

        {/* STEP 1 */}
        {step === "request" && (
          <>
            <div className="mb-4 text-center">
              <RehashSubTitle className="mb-2">تغییر رمز عبور</RehashSubTitle>
              <RehashText className="text-gray-600">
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
                customSize="medium"
                isDisabled={!isRequestFilled}
              />
            </div>
          </>
        )}

        {/* STEP 2 */}
        {step === "verify" && (
          <OtpVerification
            title="کد تأیید"
            subtitle={`کد برای ${identifier} ارسال شد`}
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
            onResend={handleOtpResend} // ✅ added
          />
        )}
      </div>
    </div>
  );
}
