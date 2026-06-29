"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";

/**
 * The "Living Pin" — Rehash's signature element. A navy pin carrying an activity
 * icon in gold, with a gold arc that traces the rim as the event fills, a cyan
 * ground-ring (where), and an optional Saffron "live now" halo. Recurs at every
 * scale: map marker (withTail), card chip, and event-detail hero glyph.
 */
export default function LivingPin({
  size = 56,
  fill = 0,
  live = false,
  withTail = false,
  groundRing = false,
  children,
  className,
}: {
  /** rendered px size of the circular body */
  size?: number;
  /** capacity fraction 0..1 (members / max) */
  fill?: number;
  /** soft Saffron pulse for in-progress events */
  live?: boolean;
  /** triangular tail → map-marker form */
  withTail?: boolean;
  /** cyan "location" ground-ring under the pin */
  groundRing?: boolean;
  /** the activity icon (gold) */
  children?: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const R = 42; // arc radius in the 100×100 viewBox
  const C = 2 * Math.PI * R;
  const clamped = Math.max(0, Math.min(1, fill));

  return (
    <div
      className={clsx("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      {/* live-now halo */}
      {live && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{ background: "var(--saffron)", filter: "blur(6px)" }}
          initial={{ opacity: 0.35, scale: 1 }}
          animate={
            reduce
              ? { opacity: 0.3, scale: 1 }
              : { opacity: [0.3, 0.55, 0.3], scale: [1, 1.12, 1] }
          }
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <svg viewBox="0 0 100 100" className="relative" width={size} height={size}>
        {/* navy body */}
        <circle cx="50" cy="50" r="38" fill="var(--brand)" />
        {/* capacity track */}
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="var(--line)"
          strokeWidth="5"
          opacity="0.5"
        />
        {/* capacity arc (gold), clockwise from top */}
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${C * clamped} ${C}`}
          transform="rotate(-90 50 50)"
        />
      </svg>

      {/* cyan ground-ring (location signal) */}
      {groundRing && (
        <span
          aria-hidden
          className="absolute -bottom-1 left-1/2 h-1.5 -translate-x-1/2 rounded-full"
          style={{
            width: size * 0.5,
            background: "var(--location)",
            opacity: 0.55,
          }}
        />
      )}

      {/* triangular tail → map-marker form */}
      {withTail && (
        <span
          aria-hidden
          className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${size * 0.13}px solid transparent`,
            borderRight: `${size * 0.13}px solid transparent`,
            borderTop: `${size * 0.18}px solid var(--brand)`,
          }}
        />
      )}

      {/* centered activity icon (gold) */}
      <span className="absolute inset-0 flex items-center justify-center text-accent">
        {children}
      </span>
    </div>
  );
}
