"use client";

import { useState } from "react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashForm from "@/components/ui/forms/rehashform";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import OtpVerification from "@/components/auth/OtpVerification";

import RehashSubTitle from "@/components/ui/typography/RehashSubTitle";
import RehashText from "@/components/ui/typography/RehashText";

import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useRouter } from "next/navigation";
type Step = "request" | "verify";

export default function ForgotPasswordPage() {
  const [verificationId, setVerificationId] = useState<string>("");
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const [step, setStep] = useState<Step>("request");
  const [identifier, setIdentifier] = useState<string>("");

  const [requestValues, setRequestValues] = useState<Record<string, string>>(
    {}
  );

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const iranPhoneRegex = /^(?:\+98|0)?9\d{9}$/;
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

  const handleRequestSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const input = String(values.identifier);
    setIdentifier(input);

    const res = await apiFetch("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ identifier: input }),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "خطا در ارسال کد",
        type: "error",
      });
      return;
    }

    setVerificationId(json.verificationId);

    showRehashToast({
      message: "کد تأیید ارسال شد",
      type: "success",
    });

    setStep("verify");
  };

  const handleResend = async () => {
    if (!verificationId) return;

    const res = await apiFetch("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ verificationId }),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ارسال مجدد ناموفق بود",
        type: "error",
      });
      return;
    }

    showRehashToast({
      message: "کد جدید ارسال شد",
      type: "success",
    });
  };

  const handleOtpSubmit = async (otp: string) => {
    const res = await apiFetch("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({
        verificationId,
        code: otp,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "کد وارد شده صحیح نیست",
        type: "error",
      });
      return;
    }
    setAuth(json.accessToken, json.user);
    showRehashToast({
      message: "ورود موفق",
      type: "success",
    });

    // backend will set refreshToken cookie + return accessToken
    // here you can redirect to dashboard
    router.push("/");
  };

  const isRequestFilled = !!requestValues.identifier?.trim();

  return (
    <div dir="rtl">
      {/* Back */}
      <div className="mb-4">
        {step === "request" ? (
          <RehashBackLink href="/login" />
        ) : (
          <RehashBackButton onClick={() => setStep("request")} />
        )}
      </div>

      {/* STEP 1 */}
      {step === "request" && (
        <>
          <div className="mb-4 text-center">
            <RehashSubTitle className="mb-2">فراموشی رمز عبور</RehashSubTitle>
            <RehashText className="text-gray-600">
              ایمیل یا شماره موبایل خود را وارد کنید
            </RehashText>
          </div>

          <RehashForm
            fields={requestFields}
            formId="request-otp-form"
            className="flex flex-col gap-4"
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

      {/* STEP 2 */}
      {step === "verify" && (
        <OtpVerification
          title="کد تأیید"
          subtitle="کد برایت ارسال شد"
          initialSeconds={60}
          onSubmitOtp={handleOtpSubmit}
          onResend={handleResend}
        />
      )}
    </div>
  );
}
