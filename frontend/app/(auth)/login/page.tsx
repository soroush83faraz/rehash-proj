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
      <h1 className="text-2xl font-bold mb-6 text-center">ورود به Rehash</h1>
      <RehashForm fields={[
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
    ]}/>
<div className="mt-4 flex items-center justify-between text-sm gap-8">

  {/* راست */}
  <Link
    href="/forgot-password"
    className="font-semibold text-green-600"
  >
    رمزت رو فراموش کردی؟
  </Link>

  {/* چپ */}
  <div className="flex items-center gap-1">
    <span className="text-gray-700">حساب کاربری نداری؟</span>
    <Link
      href="/signup"
      className="font-semibold text-green-600"
    >
      ثبت نام
    </Link>
  </div>

</div>


    </div>

    </main>
  );
}

export default Signup;