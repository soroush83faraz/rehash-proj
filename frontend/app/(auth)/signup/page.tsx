import RehashForm from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import Link from "next/link";

export default function Signup() {
  const formId = "signup-form";

  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold mb-6 text-center">
          ثبت نام در Rehash
        </h1>

        <RehashForm
          formId={formId}
          fields={[
            {
              name: "firstName",
              label: "نام",
              placeholder: "نام خود را وارد کنید",
              type: "text",
              isRequired: true,
              errorMessage: "لطفا یک اسم معتبر وارد کنید",
            },
            {
              name: "lastName",
              label: "نام خانوادگی",
              placeholder: "نام خانوادگی خود را وارد کنید",
              type: "text",
              isRequired: true,
              errorMessage: "لطفا یک فامیلی معتبر وارد کنید",
            },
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
          <span className="text-gray-700">قبلاً ثبت‌نام کردی؟</span>
          <Link href="/login" className="font-semibold text-green-600">
            ورود
          </Link>
        </div>
      </div>
    </main>
  );
}
