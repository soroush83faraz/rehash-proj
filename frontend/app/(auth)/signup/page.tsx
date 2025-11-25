"use client";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import Link from "next/link";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

import { useState } from "react";
import OtpVerification from "@/components/auth/OtpVerification";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";

export default function Signup() {
  const [step, setStep] = useState<"form" | "verify">("form");
  const [identifier, setIdentifier] = useState<string>("");
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  const [pendingUserId, setPendingUserId] = useState<string>("");

  const formId = "signup-form";

  const handleSubmit = async (values: Record<string, FormDataEntryValue>) => {
  // 1) Check availability
    const existingRes = await fetch("http://localhost:3004/auth/check-exist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ identifier: values.email }),
    });

    const existingData = await existingRes.json();
    console.log(existingData);

    if (existingData.status !== "available") {
      showRehashToast({
        message: "شماره یا ایمیل در دسترس نیست",
        type: "error",
      });
      return;
    }

    // keep identifier on UI
    setIdentifier(values.email as string);

    // 2) Create pending user
    const sendCodeRes = await fetch(
      "http://localhost:3004/auth/pending-register",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier: values.email,
          password: values.password,
        }),
      }
    );

    const sendCodeJson = await sendCodeRes.json();
      console.log(sendCodeJson);
    
      if (!sendCodeRes.ok) {
        showRehashToast({
          message: sendCodeJson?.error || "خطا در ایجاد کاربر در انتظار",
          type: "error",
        });
        return;
      }
    
      // Save pendingUserId so we can verify later
      setPendingUserId(sendCodeJson.pendingUserId);
    
      // 3) Required: Send OTP code to user
      const otpRes = await fetch("http://localhost:3004/auth/register/send-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pendingUserId: sendCodeJson.pendingUserId,
        }),
      });
    
      const otpJson = await otpRes.json();
      console.log(otpJson);
    
      if (!otpRes.ok) {
        showRehashToast({
          message: otpJson?.error || "ارسال کد ناموفق بود",
          type: "error",
        });
        return;
      }
    
      // Switch UI to OTP step
      setStep("verify");
  };


  const handleResend = async () => {
    const res = await fetch("http://localhost:3004/auth/register/send-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pendingUserId }),
    });

    const json = await res.json();

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "ارسال کد ناموفق بود",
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
    const res = await fetch("http://localhost:3004/auth/register/verify-code", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pendingUserId,
        code: otp,
      }),
    });

    const json = await res.json();
    console.log(json);

    if (!res.ok) {
      showRehashToast({
        message: json?.error || "کد وارد شده صحیح نیست",
        type: "error",
      });
      return;
    }

    showRehashToast({
      message: "ثبت نام با موفقیت انجام شد",
      type: "success",
    });

    // redirect to login if needed
    // router.push("/login");
  };


  return (
    <main>
      <div className="mb-4">
        {step === "form" ? (
          <RehashBackLink href="/" />
        ) : (
          <RehashBackButton onClick={() => setStep("form")} />
        )}
      </div>
      {/* CENTERED CONTENT BELOW */}
      <div className="flex flex-col items-center justify-center px-4">
        {/* STEP 1: SIGNUP FORM */}
        {step === "form" && (
          <>
            <RehashTitle className="mb-6 text-center">
              ثبت نام در Rehash
            </RehashTitle>

            <RehashForm
              onSubmit={handleSubmit}
              onValuesChange={setFormValues}
              initialValues={formValues}
              formId={formId}
              // logOnSubmit
              fields={[
                {
                  name: "email",
                  label: "ایمیل یا شماره",
                  placeholder: "09123456789 یا example@gmail.com",
                  type: "text",
                  isRequired: true,
                  errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
                },
                {
                  name: "password",
                  label: "رمز عبور",
                  placeholder: "حداقل ۸ کاراکتر",
                  type: "password",
                  isRequired: true,
                  errorMessage: "رمز عبور را درست وارد کنید",
                },
                {
                  name: "confirmPassword",
                  label: "تکرار رمز عبور",
                  placeholder: "رمز خود را تکرار کنید",
                  type: "password",
                  isRequired: true,
                  errorMessage: "رمز عبور را تکرار کنید",
                },
              ]}
            />

            <div className="w-full max-w-xs mt-4">
              <RehashButton
                text="ثبت نام"
                customColor="green"
                customSize="medium"
                type="submit"
                form={formId}
              />
            </div>

            <div className="flex items-center justify-center gap-1 text-sm mt-4">
              <RehashText className="text-gray-700">
                قبلاً ثبت‌نام کردی؟
              </RehashText>
              <Link href="/login" className="font-semibold text-green-600">
                ورود
              </Link>
            </div>
          </>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === "verify" && (
          <OtpVerification
            title="کد تأیید ثبت نام"
            subtitle={`کد برای ${identifier} ارسال شد`}
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
            onResend={handleResend}
          />
        )}
      </div>
    </main>
  );
}
