"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * The avatar wrapped in a gold "reputation" arc — the profile's signature element.
 * Reuses LivingPin's gold-capacity-arc language: the arc fills to rating / 5.
 * A null rating shows only the quiet track (no score yet). Sits on the twilight
 * hero, so the track is a translucent white.
 */
export default function ReputationRing({
  rating,
  size = 96,
  avatarUrl,
  initial = "U",
}: {
  rating: number | null;
  size?: number;
  avatarUrl?: string | null;
  initial?: string;
}) {
  const reduce = useReducedMotion();
  const R = 46; // arc radius within the 100×100 viewBox
  const C = 2 * Math.PI * R;
  const frac = rating == null ? 0 : Math.max(0, Math.min(1, rating / 5));
  const inset = Math.round(size * 0.12); // avatar sits inside the ring

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
      >
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="5"
        />
        {frac > 0 && (
          <motion.circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: reduce ? C * (1 - frac) : C }}
            animate={{ strokeDashoffset: C * (1 - frac) }}
            transition={{ duration: reduce ? 0 : 1, ease: [0.19, 1, 0.22, 1] }}
          />
        )}
      </svg>

      <div
        className="overflow-hidden rounded-full bg-elevated"
        style={{ width: size - inset * 2, height: size - inset * 2 }}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-2xl font-extrabold text-content">
            {initial}
          </div>
        )}
      </div>
    </div>
  );
}
