"use client";

import { Input } from "@heroui/react";

type Props = {
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

export default function CapacityField({ value, error, onChange }: Props) {
  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        ظرفیت <span className="text-red-500">*</span>
      </label>

      <Input
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="تعداد نفرات"
        radius="lg"
        classNames={{
          inputWrapper:
            "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
          input: "text-right text-sm",
        }}
      />

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
