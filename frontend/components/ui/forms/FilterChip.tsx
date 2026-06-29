"use client";

import { Check } from "lucide-react";
import clsx from "clsx";

/**
 * Toggling filter chip. Selected = Ember outline + tint; idle = Haze well.
 * Extracted so map filters and My-Activities filters share one control.
 */
export default function FilterChip({
  label,
  selected = false,
  onToggle,
  icon,
  className,
}: {
  label: string;
  selected?: boolean;
  onToggle?: () => void;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-label font-medium transition-colors duration-[var(--dur-fast)]",
        "outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
        selected
          ? "bg-accent/15 text-content ring-1 ring-accent"
          : "bg-haze text-content-muted hover:text-content",
        className
      )}
    >
      {selected ? <Check size={14} className="text-accent" /> : icon}
      {label}
    </button>
  );
}
