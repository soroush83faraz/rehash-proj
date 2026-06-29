"use client";

import { Input } from "@heroui/react";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type Props = {
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

export default function CapacityField({ value, error, onChange }: Props) {
  return (
    <section className="bg-surface rounded-2xl p-4 border border-line">
      <RehashLabel required>ظرفیت</RehashLabel>

      <Input
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="تعداد نفرات"
        radius="lg"
        classNames={{
          inputWrapper:
            "bg-surface border border-line hover:border-content-muted data-[focus-visible=true]:border-accent group-data-[focus=true]:border-accent",
          input: "text-right text-sm text-content placeholder:text-content-muted",
        }}
      />

      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </section>
  );
}
