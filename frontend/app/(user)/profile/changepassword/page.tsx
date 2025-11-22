"use client";

import React, { useState } from "react";
import Link from "next/link";
import OtpVerification from "@/components/auth/OtpVerification";
import RehashForm from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import { showRehashToast } from "@/components/ui/customizedUIs/rehashToast";

type Step = "verify" | "reset";

export default function ChangePasswordPage() {
  const [step, setStep] = useState<Step>("verify");
  const [resetValues, setResetValues] = useState<Record<string, string>>({});

  // STEP 1 → OTP submission
  const handleOtpSubmit = async (otp: string) => {
    // await api.verifyChangePasswordOtp(otp)

    showRehashToast({
      message: "کد تأیید شد",
      type: "success",
    });

    setStep("reset");
  };

  // Reset password fields (inline, not a second component)
  const resetFields = [
    {
      name: "newPassword",
      label: "رمز عبور جدید",
      isRequired: true,
      type: "password",
      placeholder: "حداقل ۸ کاراکتر",
    },
    {
      name: "confirmPassword",
      label: "تکرار رمز عبور",
      isRequired: true,
      type: "password",
      placeholder: "تکرار رمز جدید",
    },
  ];

  // Submit new password
  const handlePasswordSubmit = async (
    values: Record<string, FormDataEntryValue>
  ) => {
    const newPassword = values.newPassword as string;
    const confirm = values.confirmPassword as string;

    if (newPassword !== confirm) {
      showRehashToast({
        message: "رمزها با هم مطابقت ندارند",
        type: "error",
      });
      return;
    }

    // await api.updatePassword(newPassword)

    showRehashToast({
      message: "رمز عبور با موفقیت تغییر کرد",
      type: "success",
    });

    // router.push("/profile") ...
  };

  const isResetFilled =
    resetValues.newPassword?.trim() &&
    resetValues.confirmPassword?.trim() &&
    resetValues.confirmPassword === resetValues.newPassword;

  return (
    <div className="flex min-h-screen justify-center items-start px-4 pt-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6" dir="rtl">
        {/* Back */}
        <div className="mb-4 flex justify-start">
          <Link
            href="/profile"
            className="text-sm text-gray-500 hover:opacity-70"
          >
            &lt; بازگشت
          </Link>
        </div>

        {/* STEP 1: OTP Verification */}
        {step === "verify" && (
          <OtpVerification
            title="تأیید هویت"
            subtitle="کد برای تغییر رمز عبور ارسال شد"
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
          />
        )}

        {/* STEP 2: Reset Password Form */}
        {step === "reset" && (
          <>
            <div className="mb-4 text-start">
              <h2 className="mb-2 text-3xl font-extrabold">تعیین رمز جدید</h2>
              <p className="text-gray-600">رمز عبور جدید را وارد کن</p>
            </div>

            <RehashForm
              fields={resetFields}
              formId="reset-password-form"
              className="w-full flex flex-col gap-4"
              onValuesChange={setResetValues}
              onSubmit={handlePasswordSubmit}
            />

            <div className="mt-6">
              <RehashButton
                text="تغییر رمز عبور"
                type="submit"
                form="reset-password-form"
                isDisabled={!isResetFilled}
                customSize="medium"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
