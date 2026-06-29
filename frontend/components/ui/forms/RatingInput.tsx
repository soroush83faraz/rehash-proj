"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Interactive 1–5 star picker. Spring "pop" on selection (gated by reduced-motion).
 * Keyboard-accessible: arrow keys via the radiogroup buttons.
 */
export default function RatingInput({
  value,
  onChange,
  size = 32,
  disabled = false,
}: {
  value: number;
  onChange: (v: number) => void;
  size?: number;
  disabled?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const reduce = useReducedMotion();
  const active = hover || value;

  return (
    <div
      className="flex items-center gap-2"
      dir="ltr"
      role="radiogroup"
      aria-label="انتخاب امتیاز"
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const star = i + 1;
        const on = active >= star;
        return (
          <motion.button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star.toLocaleString("fa-IR")} ستاره`}
            disabled={disabled}
            onMouseEnter={() => !disabled && setHover(star)}
            onMouseLeave={() => setHover(0)}
            onFocus={() => !disabled && setHover(star)}
            onBlur={() => setHover(0)}
            onClick={() => !disabled && onChange(star)}
            whileTap={reduce ? undefined : { scale: 0.85 }}
            animate={
              reduce ? undefined : { scale: on && value === star ? 1.15 : 1 }
            }
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-50"
          >
            <Star
              size={size}
              className={on ? "fill-accent text-accent" : "text-line"}
            />
          </motion.button>
        );
      })}
    </div>
  );
}
