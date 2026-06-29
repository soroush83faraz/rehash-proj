"use client";

import { CalendarDays } from "lucide-react";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type Props = {
  value: string;
  error?: string;
  onOpen: () => void;
};

export default function DateTimeField({ value, error, onOpen }: Props) {
  return (
    <section className="bg-surface rounded-2xl p-4 border border-line">
      <RehashLabel required>تاریخ و ساعت شروع</RehashLabel>

      <button
        onClick={onOpen}
        type="button"
        className="w-full flex items-center justify-between gap-2 text-right px-4 py-3 rounded-2xl border border-line bg-surface hover:border-content-muted text-sm text-content transition-colors"
      >
        <span className={value ? "text-content" : "text-content-muted"}>
          {value ? value : "انتخاب تاریخ و ساعت"}
        </span>
        <CalendarDays className="w-5 h-5 shrink-0 text-content-muted" />
      </button>

      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </section>
  );
}
