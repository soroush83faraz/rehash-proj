"use client";

import React from "react";
import { ChevronRight } from "lucide-react";

type BackVariant = "surface" | "glass";

type Props = {
  onClick: () => void;
  className?: string;
  /** accessible label (the button itself is icon-only) */
  label?: string;
  /** "surface" on light pages, "glass" over a gradient/dark hero */
  variant?: BackVariant;
};

export const backButtonClasses = (variant: BackVariant) =>
  [
    "inline-flex h-11 w-11 items-center justify-center rounded-full",
    "transition duration-200 active:scale-90",
    variant === "glass"
      ? "border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/20"
      : "border border-line bg-surface text-content shadow-elev-1 hover:bg-content/5",
  ].join(" ");

export default function RehashBackButton({
  onClick,
  className = "",
  label = "بازگشت",
  variant = "surface",
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`${backButtonClasses(variant)} ${className}`}
    >
      {/* RTL: "back" points right */}
      <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
    </button>
  );
}
