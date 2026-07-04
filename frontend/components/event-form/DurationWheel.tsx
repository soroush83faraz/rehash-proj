"use client";

import { useMemo } from "react";
import WheelColumn, { type WheelItem } from "./WheelColumn";
import { toFa } from "./jalaliWheel";

// iPhone-clock-style duration picker: two wheels — hours (left) | minutes (right),
// Persian numerals — rendered inline on the form. Total is clamped to 0..24h.
const MAX_MIN = 24 * 60;

const HOURS: WheelItem[] = Array.from({ length: 25 }, (_, h) => ({ value: h, label: toFa(h) }));
const MINUTES: WheelItem[] = Array.from({ length: 12 }, (_, i) => ({
  value: i * 5,
  label: toFa(String(i * 5).padStart(2, "0")),
}));

export default function DurationWheel({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (minutes: number) => void;
}) {
  const total = Math.min(MAX_MIN, Math.max(0, value ?? 120));
  const hours = Math.floor(total / 60);
  const mins = useMemo(() => (Math.round((total % 60) / 5) * 5) % 60, [total]);

  const setHours = (h: number) => {
    let m = mins;
    if (h >= 24) m = 0; // 24h cap → minutes pinned to 0
    onChange(Math.min(MAX_MIN, h * 60 + m));
  };
  const setMins = (m: number) => {
    const mm = hours >= 24 ? 0 : m;
    onChange(Math.min(MAX_MIN, hours * 60 + mm));
  };

  return (
    <div
      dir="ltr"
      className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-md)] bg-haze px-2"
    >
      <WheelColumn
        items={HOURS}
        value={hours}
        onChange={setHours}
        ariaLabel="ساعت"
        visibleRows={3}
        itemHeight={32}
        fadeColor="var(--haze)"
      />
      <WheelColumn
        items={MINUTES}
        value={mins}
        onChange={setMins}
        ariaLabel="دقیقه"
        loop
        visibleRows={3}
        itemHeight={32}
        fadeColor="var(--haze)"
      />
    </div>
  );
}
