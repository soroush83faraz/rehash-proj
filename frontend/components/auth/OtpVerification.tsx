"use client";

import { useEffect, useState } from "react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import OtpInput from "@/components/ui/forms/OtpInput";
import { useAuthMood } from "./AuthMood";

type OtpVerificationProps = {
  /** return `false` for a wrong code (buddies wince) */
  onSubmitOtp: (otp: string) => void | boolean | Promise<void | boolean>;
  onResend: () => void | Promise<void>;
  initialSeconds?: number;
  length?: number;
};

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const toFa = (s: string) => s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);

const formatTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export default function OtpVerification({
  onSubmitOtp,
  onResend,
  initialSeconds = 60,
  length = 6,
}: OtpVerificationProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [code, setCode] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const mood = useAuthMood();

  // Keep the buddies glancing down at the code while this step is open.
  useEffect(() => {
    mood.setFocused("otp");
    return () => mood.setFocused(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const submit = async (value: string) => {
    if (busy || value.length < length) return;
    setBusy(true);
    mood.setStatus("submitting");
    try {
      const result = await onSubmitOtp(value);
      mood.setStatus(result === false ? "error" : "success");
    } catch {
      mood.setStatus("error");
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending) return;
    setIsResending(true);
    await onResend();
    setCode("");
    setResetKey((k) => k + 1);
    setSecondsLeft(initialSeconds);
    setIsResending(false);
  };

  const canResend = secondsLeft === 0 && !isResending;

  return (
    <div className="flex flex-col gap-7">
      <OtpInput
        key={resetKey}
        length={length}
        onChange={setCode}
        onComplete={submit}
      />

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={handleResend}
          disabled={!canResend}
          className={`py-2 font-semibold ${
            canResend
              ? "text-navy-700 dark:text-gold-400 hover:opacity-80"
              : "cursor-not-allowed text-content-muted/60"
          }`}
        >
          ارسال مجدد کد
        </button>
        <span dir="ltr" className="font-medium text-content-muted">
          {toFa(formatTime(secondsLeft))}
        </span>
      </div>

      <RehashButton
        text="تأیید و ادامه"
        customSize="medium"
        isDisabled={code.length < length}
        isLoading={busy}
        onClick={() => submit(code)}
      />
    </div>
  );
}
