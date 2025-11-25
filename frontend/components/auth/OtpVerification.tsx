"use client";

import { useEffect, useState } from "react";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";

import RehashSubTitle from "@/components/ui/typography/RehashSubTitle";
import RehashText from "@/components/ui/typography/RehashText";

type OtpVerificationProps = {
  onSubmitOtp: (otp: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  /** Optional text overrides so you can reuse this later (e.g. in change-password flow) */
  title?: string;
  subtitle?: string;
  /** Seconds for timer, default 60 */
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

  // resend handler (calls parent + resets timer)
  const handleResendClick = async () => {
    if (secondsLeft > 0) return;

    // mock API call – replace with real resend
    await onResend();  

    setSecondsLeft(initialSeconds);
  };

  return (
    <>
      <div className="mb-4 text-start">
        <RehashSubTitle className="mb-2 text-3xl font-extrabold">
          {title}
        </RehashSubTitle>
        <RehashText className="text-gray-600">{subtitle}</RehashText>
      </div>

      <RehashForm
        fields={verifyFields}
        formId="verify-otp-form"
        className="w-full flex flex-col gap-4"
        onSubmit={handleVerifySubmit}
        onValuesChange={setVerifyValues}
      />

      {/* resend + timer row */}
      <div className="mt-2 flex justify-between text-sm text-gray-500 px-1">
        <button
          type="button"
          onClick={handleResendClick}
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
  );
}
