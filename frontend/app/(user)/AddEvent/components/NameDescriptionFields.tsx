"use client";

import { Input, Textarea } from "@heroui/react";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type Props = {
  name: string;
  description: string;
  nameError?: string;
  onChangeName: (v: string) => void;
  onChangeDescription: (v: string) => void;
};

const fieldClassNames = {
  inputWrapper:
    "bg-surface border border-line hover:border-content-muted data-[focus-visible=true]:border-accent group-data-[focus=true]:border-accent",
  input: "text-right text-sm text-content placeholder:text-content-muted",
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
      <section className="bg-surface rounded-2xl p-4 border border-line">
        <RehashLabel required>نام فعالیت</RehashLabel>

        <Input
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder="مثلاً: فوتبال پنج‌شنبه شب"
          radius="lg"
          classNames={fieldClassNames}
        />

        {nameError && <p className="text-danger text-xs mt-1">{nameError}</p>}
      </section>

      {/* Description */}
      <section className="bg-surface rounded-2xl p-4 border border-line">
        <RehashLabel>توضیحات</RehashLabel>

        <Textarea
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="اگر توضیحی لازم است بنویس..."
          minRows={4}
          radius="lg"
          classNames={fieldClassNames}
        />
      </section>
    </>
  );
}
