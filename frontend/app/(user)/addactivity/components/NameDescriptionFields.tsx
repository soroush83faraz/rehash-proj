"use client";

import { Input, Textarea } from "@heroui/react";

type Props = {
  name: string;
  description: string;
  nameError?: string;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
};

export default function NameDescriptionFields({
  name,
  description,
  nameError,
  onChangeName,
  onChangeDescription,
}: Props) {
  return (
    <>
      {/* Name */}
      <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

        <label className="block text-sm font-medium mb-2">
          نام فعالیت <span className="text-red-500">*</span>
        </label>

        <Input
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="مثلاً: فوتبال پنج‌شنبه شب"
          radius="lg"
          classNames={{
            inputWrapper:
              "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
            input: "text-right text-sm",
          }}
        />

        {nameError && <p className="text-red-500 text-xs mt-1">{nameError}</p>}
      </section>

      {/* Description */}
      <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

        <label className="block text-sm font-medium mb-2">توضیحات</label>

        <Textarea
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="اگر توضیحی لازم است بنویس..."
          minRows={4}
          radius="lg"
          classNames={{
            inputWrapper:
              "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
            input: "text-right text-sm",
          }}
        />
      </section>
    </>
  );
}
