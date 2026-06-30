"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Living "aurora" backdrop for the cinematic auth flow: a twilight gradient
 * base with a few large, blurred, slowly-drifting colour blobs (gold / cyan /
 * saffron). Honours prefers-reduced-motion (static blobs).
 */
export default function AuroraBackground() {
  const reduce = useReducedMotion();

  const Blob = ({
    className,
    color,
    duration,
    move,
    opacity = 0.4,
  }: {
    className: string;
    color: string;
    duration: number;
    move: { x: number[]; y: number[]; scale: number[] };
    opacity?: number;
  }) => (
    <motion.div
      aria-hidden
      className={`absolute rounded-full ${className}`}
      style={{ background: color, filter: "blur(80px)", opacity }}
      animate={reduce ? undefined : move}
      transition={{
        duration,
        repeat: Infinity,
        repeatType: "mirror",
        ease: "easeInOut",
      }}
    />
  );

  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden"
      style={{ background: "var(--grad-twilight)" }}
    >
      <Blob
        className="-left-24 top-4 h-80 w-80"
        color="var(--accent)"
        duration={15}
        opacity={0.38}
        move={{ x: [0, 70, 0], y: [0, 50, 0], scale: [1, 1.25, 1] }}
      />
      <Blob
        className="-right-16 top-1/3 h-72 w-72"
        color="var(--location)"
        duration={19}
        opacity={0.32}
        move={{ x: [0, -60, 0], y: [0, 70, 0], scale: [1, 1.2, 1] }}
      />
      <Blob
        className="bottom-[-6rem] left-1/4 h-96 w-96"
        color="var(--saffron)"
        duration={23}
        opacity={0.3}
        move={{ x: [0, 50, 0], y: [0, -50, 0], scale: [1.1, 1, 1.1] }}
      />
      {/* legibility vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 50% 30%, transparent 40%, rgba(0,8,20,0.55) 100%)",
        }}
      />
    </div>
  );
}
