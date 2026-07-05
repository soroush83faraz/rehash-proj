"use client";

import type { ActivityCategory } from "@/types/event";

const TABS: { id: ActivityCategory | ""; label: string }[] = [
  { id: "", label: "همه" },
  { id: "SPORTS", label: "ورزشی" },
  { id: "FUN", label: "تفریحی" },
  { id: "INTELLECTUAL", label: "فکری" },
];

/**
 * Segmented category selector (همه/ورزشی/تفریحی/فکری). Shared so the map filter
 * sheet and the My-Events filter sheet use the exact same control.
 */
export default function CategoryTabs({
  value,
  onChange,
  className = "",
}: {
  value: ActivityCategory | "";
  onChange: (v: ActivityCategory | "") => void;
  className?: string;
}) {
  return (
    <div className={`flex gap-1 rounded-full bg-haze p-1 ${className}`}>
      {TABS.map((t) => {
        const on = value === t.id;
        return (
          <button
            key={t.label}
            type="button"
            onClick={() => onChange(t.id)}
            className={`flex-1 rounded-full py-1.5 text-label font-semibold transition ${
              on ? "bg-accent text-on-accent shadow-elev-1" : "text-content-muted"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
