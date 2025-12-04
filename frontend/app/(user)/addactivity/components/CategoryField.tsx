"use client";

import { Select, SelectItem } from "@heroui/react";

type Props = {
  value: ActivityCategory | "";
  error?: string;
  onChange: (v: ActivityCategory) => void;
};

export default function CategoryField({ value, error, onChange }: Props) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        نوع فعالیت <span className="text-red-500">*</span>
      </label>

      <Select
        selectedKeys={value ? [value] : []}
        onSelectionChange={(keys) => {
          const [first] = Array.from(keys) as ActivityCategory[];
          if (first) onChange(first);
        }}
        placeholder="انتخاب کنید"
        radius="lg"
        classNames={{
          trigger:
            "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
          value: "text-right",
        }}
      >
        <SelectItem key="sports">فعالیت‌های ورزشی</SelectItem>
        <SelectItem key="fun">فعالیت‌های خوش‌گذرونی</SelectItem>
        <SelectItem key="intellectual">فعالیت‌های فکری</SelectItem>
      </Select>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
