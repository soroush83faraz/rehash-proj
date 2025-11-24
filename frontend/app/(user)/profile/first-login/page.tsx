import RehashForm, { FieldConfig } from "@/components/forms/rehashform";
import RehashButton from "@/components/ui/customizedUIs/RehashButton";
import GenderSelector from "../components/genderselector";

export default function SignupForm() {
  const formId = "signup-form";

  const fields: FieldConfig[] = [
    {
      kind: "input",
      name: "email",
      label: "ایمیل",
      placeholder: "ایمیل خود را وارد کنید",
      type: "email",
      isRequired: true,
      autoComplete: "email",
      errorMessage: "ایمیل الزامی است",
      pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", // حتما string بمونه
      patternErrorMessage: "فرمت ایمیل صحیح نیست",
    },
    {
      kind: "input",
      name: "password",
      label: "رمز عبور",
      placeholder: "حداقل ۸ کاراکتر",
      type: "password",
      isRequired: true,
      autoComplete: "new-password",
      errorMessage: "رمز عبور الزامی است",
    },
    {
      kind: "input",
      name: "confirmPassword",
      label: "تکرار رمز عبور",
      placeholder: "رمز عبور را دوباره وارد کنید",
      type: "password",
      isRequired: true,
      autoComplete: "new-password",
      errorMessage: "تکرار رمز عبور الزامی است",
    },
    {
      kind: "datePicker",
      name: "birthday",
      label: "تاریخ تولد",
      variant: "bordered",
      color: "success",
      isRequired: true,
    },
    {
      kind: "input",
      name: "phone",
      label: "شماره موبایل",
      placeholder: "09123456789",
      type: "tel",
      pattern: "^09\\d{9}$",
      patternErrorMessage: "فرمت شماره موبایل صحیح نیست",
    },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm rounded-2xl p-6">
        <h1 className="mb-4 text-center text-xl font-semibold">
          تکمیل پروفایل کاربر
        </h1>
        <h6 className="mb-4 text-center text-sm leading-relaxed">
          لطفا اطلاعات پایه‌ای پروفایل خود را تکمیل نمایید. نام و نام خانوادگی
          الزامی و بقیه‌ی فیلدها اختیاری هستند.
        </h6>

        {/* 👇 اینجا را به React بگو اگر اختلاف جزئی بود، غر نزن */}
        <div suppressHydrationWarning>
          <RehashForm
            fields={fields}
            formId={formId}
            className="w-full flex flex-col gap-4"
            logOnSubmit
          />

          <GenderSelector formId={formId} />
        </div>

        <div className="w-full mt-6">
          <RehashButton
            text="تایید"
            customColor="green"
            customSize="medium"
            type="submit"
            form={formId}
          />
        </div>
      </div>
    </div>
  );
}
