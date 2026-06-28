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
          "rounded-full px-5 py-3 min-h-11",
          "bg-surface border border-line text-content",
          "hover:bg-content/5 transition-all",
          "min-w-[120px]",                // ← حداقل عرض برای دکمه خوب
          "text-center",

          // حالت انتخاب
          "data-[selected=true]:bg-accent",
          "data-[selected=true]:border-accent",
          "data-[selected=true]:text-on-accent",
          "data-[selected=true]:font-semibold",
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
