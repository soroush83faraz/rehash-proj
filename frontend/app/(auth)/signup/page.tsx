import React from 'react';
import RehashForm from '@/components/forms/rehashform';
import Link from 'next/link';

const Signup = () => {
  const handleSubmit = (data: Record<string, string>) => {
    // replace with real signup logic (API call)
    console.log('signup submit', data);
  };

  return (
    <main>
      <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-2xl font-bold mb-6 text-center">ثبت نام در Rehash</h1>
      <RehashForm fields={[{
          name: "firstName",
          label: "نام",
          placeholder: "نام خود را وارد کنید",
          type: "text",
          isRequired: true,
          errorMessage: "لطفا یک اسم معتبر وارد کنید",
          labelPlacement: "outside",
        },
        {
          name: "lastName",
          label: "نام خانوادگی",
          placeholder: "نام خانوادگی خود را وارد کنید",
          type: "text",
          isRequired: true,
          errorMessage: "لطفا یک فامیلی معتبر وارد کنید",
          labelPlacement: "outside",
        },
        {
        name: "email",
        label: "ایمیل یا شماره",
        placeholder: "09123456789 یا example@gmail.com",
        type: "text",
        isRequired: true,
        errorMessage: "لطفا یک ایمیل معتبر وارد کنید",
        labelPlacement: "outside",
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
    ]}/>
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

export default Signup;