import React from "react";
import RehashForm from "@/components/ui/forms/rehashform";
import RehashButton from "@/components/ui/buttons/RehashButton";
import Link from "next/link";

const Login = () => {
  const formId = "login-form";

  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold mb-6 text-center">ورود به Rehash</h1>

        <RehashForm
          formId={formId}
          logOnSubmit    
          fields={[
            {
              name: "email",
              label: "ایمیل یا شماره",
              placeholder: "09123456789 یا example@gmail.com",
              type: "text",
              isRequired: true,
              errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
              labelPlacement: "outside",
              // اگر خواستی می‌تونی pattern هم اضافه کنی
              // pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
            },
            {
              name: "password",
              label: "رمز عبور",
              placeholder: "حداقل ۸ کاراکتر",
              type: "password",
              isRequired: true,
              errorMessage: "رمز عبور را درست وارد کنید",
            },
          ]}
        />

        <div className="w-full max-w-xs mt-2 text-right">
          <Link
            href="/forgetpassword"
            className="font-semibold text-green-600 text-sm"
          >
            رمزت رو فراموش کردی؟
          </Link>
        </div>

        <div className="w-full max-w-xs mt-3">
          <RehashButton
            text="ورود"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}   
          />
        </div>

        <div className="flex items-center justify-center gap-1 text-sm mt-4">
          <span>حساب کاربری نداری؟</span>
          <Link href="/signup" className="font-semibold text-green-600">
            ثبت نام
          </Link>
        </div>
      </div>
    </main>
  );
};

export default Login;
