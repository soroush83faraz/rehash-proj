"use client";

import { Minus, Plus, Users } from "lucide-react";
import { toFa } from "./jalaliWheel";

const MIN = 1;
const MAX = 99;

/**
 * Premium −/value/+ capacity control. Stores an ASCII integer string ("" until
 * first interaction) so Number(value) and the existing validation stay unchanged;
 * only the displayed digits are Persian.
 */
export default function CapacityStepper({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const current = value === "" ? 0 : Number(value);
  const set = (n: number) => onChange(String(Math.min(MAX, Math.max(MIN, n))));

  const dec = () => set((current || MIN) - 1);
  const inc = () => set((current || MIN - 1) + 1);

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-content-muted">
        <Users className="h-5 w-5" />
        <span className="text-label">نفر</span>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="کاهش ظرفیت"
          onClick={dec}
          disabled={current <= MIN}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-haze text-content transition-colors hover:bg-content/5 disabled:opacity-40"
        >
          <Minus className="h-5 w-5" />
        </button>

        <span
          aria-live="polite"
          className={`min-w-[2.5rem] text-center text-title font-extrabold tabular-nums ${
            value === "" ? "text-content-muted/60" : "text-content"
          }`}
        >
          {value === "" ? "—" : toFa(current)}
        </span>

        <button
          type="button"
          aria-label="افزایش ظرفیت"
          onClick={inc}
          disabled={current >= MAX}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-on-accent transition-transform active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
