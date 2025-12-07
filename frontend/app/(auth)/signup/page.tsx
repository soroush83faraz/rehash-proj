"use client";

import { useState, useEffect } from "react";

import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import Link from "next/link";

import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

import OtpVerification from "@/components/auth/OtpVerification";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import { apiFetch } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";

// 🔹 helper to delete a pending user
async function deletePendingUser(pendingUserId: string) {
  if (!pendingUserId) return;

  try {
    const res = await apiFetch("/auth/pending-delete", {
      method: "POST",
      body: JSON.stringify({ pendingUserId }),
    });

    const json = await res.json();

    if (!res.ok) {
      console.error("Failed to delete pending user:", json);
    } else {
      console.log("Pending user deleted:", json);
    }
  } catch (err) {
    console.error("Error while deleting pending user:", err);
  }
}

export default function Signup() {
  const [step, setStep] = useState<"form" | "verify">("form");
  const [identifier, setIdentifier] = useState<string>("");
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  const [pendingUserId, setPendingUserId] = useState<string>("");

  const formId = "signup-form";
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  // 🔒 when leaving the page (component unmount), delete pending user if still pending
  useEffect(() => {
    return () => {
      if (pendingUserId) {
        void deletePendingUser(pendingUserId);
      }
    };
  }, [pendingUserId]);

  // 🔙 back from verify → form: also delete pending user
  const handleBackToForm = () => {
    if (pendingUserId) {
      void deletePendingUser(pendingUserId);
      setPendingUserId(""); // clear local state so we don't try again on unmount
    }
    setStep("form");
  };

  const handleSubmit = async (values: Record<string, FormDataEntryValue>) => {
    // 1) Check availability
    const existingRes = await apiFetch("/auth/check-exist", {
      method: "POST",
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
    const sendCodeRes = await apiFetch("/auth/pending-register", {
      method: "POST",
      body: JSON.stringify({
        identifier: values.email,
        password: values.password,
      }),
    });

    const sendCodeJson = await sendCodeRes.json();
    console.log(sendCodeJson);

    if (!sendCodeRes.ok) {
      showRehashToast({
        message: sendCodeJson?.error || "خطا در ایجاد کاربر در انتظار",
        type: "error",
      });
      return;
    }

    // store pending user id so we can verify OR delete it later
    setPendingUserId(sendCodeJson.pendingUserId);

    // 3) Send OTP
    const otpRes = await apiFetch("/auth/register/send-code", {
      method: "POST",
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

    setStep("verify");
  };

  const handleResend = async () => {
    const res = await apiFetch("/auth/register/send-code", {
      method: "POST",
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
    const res = await apiFetch("/auth/register/verify-code", {
      method: "POST",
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

    // ✅ user is now verified → this is no longer a "pending" user
    setPendingUserId("");

    setAuth(json.accessToken, json.user);
    console.log("setAuth", json.accessToken, json.user);
    showRehashToast({
      message: "ثبت نام با موفقیت انجام شد",
      type: "success",
    });

    router.push("/profile/first-login");
  };

  return (
    <main>
      {/* Back Button Row */}
      <div className="mb-4">
        {step === "form" ? (
          // Back to home → pending-delete handled by unmount effect
          <RehashBackLink href="/" />
        ) : (
          // Back to step 1 inside the same page → delete pending user
          <RehashBackButton onClick={handleBackToForm} />
        )}
      </div>

      {/* STEP 1 — FORM */}
      {step === "form" && (
        <div className="min-h-screen flex flex-col items-center justify-center px-4">
          <RehashTitle className="mb-6 text-center">
            ثبت نام در Rehash
          </RehashTitle>

          <RehashForm
            onSubmit={handleSubmit}
            onValuesChange={setFormValues}
            initialValues={formValues}
            formId={formId}
            fields={[
              {
                name: "email",
                label: "ایمیل یا شماره",
                placeholder: "09123456789 یا example@gmail.com",
                type: "text",
                isRequired: true,
                validationType: "emailOrIranPhone",
                patternErrorMessage: "ایمیل یا شماره موبایل معتبر وارد کنید",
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
        </div>
      )}

      {/* STEP 2 — OTP */}
      {step === "verify" && (
        <div dir="rtl">
          <OtpVerification
            title="کد تأیید ثبت نام"
            subtitle={`کد برای ${identifier} ارسال شد`}
            initialSeconds={60}
            onSubmitOtp={handleOtpSubmit}
            onResend={handleResend}
          />
        </div>
      )}
    </main>
  );
}
