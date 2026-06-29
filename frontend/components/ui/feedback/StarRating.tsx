"use client";

import { Star, StarHalf } from "lucide-react";
import clsx from "clsx";

const SIZES = { sm: 14, md: 18, lg: 24 } as const;

/**
 * Read-only 1–5 star display in Ember gold. Supports halves.
 * Optionally shows the numeric value + count in Persian numerals.
 */
export default function StarRating({
  value,
  count,
  size = "md",
  showValue = false,
  className,
}: {
  value: number;
  count?: number;
  size?: keyof typeof SIZES;
  showValue?: boolean;
  className?: string;
}) {
  const px = SIZES[size];
  const rounded = Math.round(value * 2) / 2; // nearest half

  return (
    <div
      className={clsx("flex items-center gap-1.5", className)}
      dir="ltr"
      role="img"
      aria-label={`امتیاز ${value.toLocaleString("fa-IR")} از ۵`}
    >
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const star = i + 1;
          const full = rounded >= star;
          const half = !full && rounded >= star - 0.5;
          return half ? (
            <StarHalf
              key={i}
              size={px}
              className="fill-accent text-accent"
            />
          ) : (
            <Star
              key={i}
              size={px}
              className={full ? "fill-accent text-accent" : "text-line"}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-caption font-semibold text-content">
          {value.toLocaleString("fa-IR")}
          {typeof count === "number" && (
            <span className="text-content-muted font-normal">
              {" "}
              ({count.toLocaleString("fa-IR")})
            </span>
          )}
        </span>
      )}
    </div>
  );
}
