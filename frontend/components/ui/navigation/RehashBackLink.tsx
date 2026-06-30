"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { backButtonClasses } from "./RehashBackButton";

type Props = {
  href: string;
  className?: string;
  /** accessible label (the control is icon-only) */
  label?: string;
  /** "surface" on light pages, "glass" over a gradient/dark hero */
  variant?: "surface" | "glass";
};

export default function RehashBackLink({
  href,
  className = "",
  label = "بازگشت",
  variant = "surface",
}: Props) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`${backButtonClasses(variant)} ${className}`}
    >
      <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
    </Link>
  );
}
