"use client";

import { faNum } from "@/lib/date";

/**
 * A single stat as a quiet surface tile: big display numeral + label.
 * `null` renders "—". Numbers are shown in Persian digits.
 */
export default function StatTile({
  value,
  label,
  hint,
}: {
  value: number | string | null;
  label: string;
  hint?: string;
}) {
  const display =
    value == null ? "—" : typeof value === "number" ? faNum(value) : value;

  return (
    <div className="flex flex-col rounded-[var(--radius-lg)] bg-surface p-4 shadow-elev-1">
      <span className="font-display text-title font-extrabold text-content">{display}</span>
      <span className="mt-0.5 text-caption text-content-muted">{label}</span>
      {hint && <span className="mt-0.5 text-micro text-content-muted/80">{hint}</span>}
    </div>
  );
}
