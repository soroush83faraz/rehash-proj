"use client";

import { Chip, Input } from "@heroui/react";

const OPTIONS = {
  sports: [
    "فوتبال","بسکتبال","والیبال","دویدن","یوگا","شنا","بدنسازی","کوهنوردی",
  ],
  fun: [
    "کافه","پیاده‌روی","سینما","موزه","اتاق فرار","بردگیم","پیک‌نیک",
  ],
  intellectual: [
    "کتاب‌خوانی","شطرنج","بحث علمی","زبان","برنامه‌نویسی","باشگاه مطالعه",
  ],
};

type Props = {
  category: ActivityCategory | "";
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

export default function SubcategoryField({
  category,
  value,
  error,
  onChange,
}: Props) {
  const items = category ? OPTIONS[category] : [];

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        نوع فعالیت (جزئی‌تر) <span className="text-red-500">*</span>
      </label>

      {!category ? (
        <p className="text-xs text-gray-500">ابتدا دسته کلی را انتخاب کن.</p>
      ) : (
        <>
          <p className="text-xs text-gray-500 mb-2">
            یکی از گزینه‌ها را انتخاب کن یا خودت بنویس.
          </p>

          <div className="flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto">
            {items.map((item) => {
              const selected = value === item;
              return (
                <Chip
                  key={item}
                  onClick={() => onChange(item)}
                  variant={selected ? "solid" : "bordered"}
                  color={selected ? "success" : "default"}
                  className="cursor-pointer text-xs px-3 py-1"
                >
                  {item}
                </Chip>
              );
            })}
          </div>

          <Input
            value={value}
            placeholder="یا بنویس..."
            onChange={(e) => onChange(e.target.value)}
            radius="lg"
            classNames={{
              inputWrapper:
                "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
              input: "text-right text-sm",
            }}
          />
        </>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
