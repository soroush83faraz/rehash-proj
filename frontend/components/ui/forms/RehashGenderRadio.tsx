import { cn, Radio } from "@heroui/react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GenderRadio = (props: any) => {
  const { children, ...otherProps } = props;

  return (
    <Radio
      {...otherProps}
      classNames={{
        base: cn(
          "inline-flex items-center justify-center cursor-pointer select-none",
          "rounded-full px-5 py-3",
          "bg-content1 border border-default-200",
          "hover:bg-default-100 transition-all",
          "min-w-[120px]",                // ← اینجاست! حداقل عرض برای دکمه خوب
          "text-center",

          // حالت انتخاب
          "data-[selected=true]:bg-success-100",
          "data-[selected=true]:border-success",
          "data-[selected=true]:text-success-700",
        ),

        // مخفی‌سازی دکمه رادیو
        wrapper: "hidden",
        indicator: "hidden",
        control: "hidden",
      }}
    >
      {children}
    </Radio>
  );
};
