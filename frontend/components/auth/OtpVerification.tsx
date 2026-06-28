"use client";

import { useEffect, useState } from "react";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";

import RehashSubTitle from "@/components/ui/typography/RehashSubTitle";
import RehashText from "@/components/ui/typography/RehashText";

type OtpVerificationProps = {
  onSubmitOtp: (otp: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  title?: string;
  subtitle?: string;
  initialSeconds?: number;
};

const formatTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export default function OtpVerification({
  onSubmitOtp,
  onResend,
  title = "کد تأیید",
  subtitle = "کد برایت ارسال شد",
  initialSeconds = 60,
}: OtpVerificationProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [verifyValues, setVerifyValues] = useState<Record<string, string>>({});
  const [isResending, setIsResending] = useState(false); // 👈 NEW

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

  const isVerifyFilled = !!verifyValues.otp?.trim();

  // handle form submit
  const handleVerifySubmit = (values: Record<string, FormDataEntryValue>) => {
    const otp = (values.otp as string) ?? "";
    onSubmitOtp(otp);
  };

  // countdown effect
  useEffect(() => {
    if (secondsLeft === 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  // resend handler
  const handleResendClick = async () => {
    if (secondsLeft > 0 || isResending) return;

    setIsResending(true); // 👈 instant disable

    await onResend(); // call parent handler

    setSecondsLeft(initialSeconds);
    setIsResending(false); // allow next resend after timer finishes
  };

  return (
    <>
      <div className="mb-4 text-start">
        <RehashSubTitle className="mb-2 text-3xl font-extrabold">
          {title}
        </RehashSubTitle>
        <RehashText className="text-content-muted">{subtitle}</RehashText>
      </div>

      <RehashForm
        fields={verifyFields}
        formId="verify-otp-form"
        className="w-full flex flex-col gap-4"
        onSubmit={handleVerifySubmit}
        onValuesChange={setVerifyValues}
      />

      {/* resend + timer row */}
      <div className="mt-2 flex justify-between items-center text-sm text-content-muted px-1">
        <button
          type="button"
          onClick={handleResendClick}
          disabled={secondsLeft > 0 || isResending} // 👈 full disable logic
          className={`py-2 ${
            secondsLeft > 0 || isResending
              ? "cursor-not-allowed text-content-muted/60"
              : "text-navy-700 dark:text-gold-400 hover:opacity-80 font-semibold"
          }`}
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
  );
}
