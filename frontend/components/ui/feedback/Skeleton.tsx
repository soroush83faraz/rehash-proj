"use client";

import clsx from "clsx";

/**
 * Shimmer placeholder. Uses the Haze well color so it reads as a sunken slot.
 * Respects prefers-reduced-motion (no pulse).
 */
export default function Skeleton({
  className,
  rounded = "md",
}: {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "xl" | "full";
}) {
  const radius = {
    sm: "rounded-[var(--radius-sm)]",
    md: "rounded-[var(--radius-md)]",
    lg: "rounded-[var(--radius-lg)]",
    xl: "rounded-[var(--radius-xl)]",
    full: "rounded-full",
  }[rounded];

  return (
    <div
      aria-hidden
      className={clsx(
        "bg-haze animate-pulse motion-reduce:animate-none",
        radius,
        className
      )}
    />
  );
}
