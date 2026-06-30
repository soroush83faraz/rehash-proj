"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";

const SPARKS = Array.from({ length: 16 });

/**
 * Full-bleed success celebration: a gold flash, radial sparks, a spring-in
 * check badge, and the message. Plays once; the parent navigates after.
 */
export default function Celebration({ message }: { message: string }) {
  return (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* flash */}
      <motion.div
        aria-hidden
        className="absolute h-64 w-64 rounded-full"
        style={{ background: "var(--accent)", filter: "blur(48px)" }}
        initial={{ scale: 0, opacity: 0.85 }}
        animate={{ scale: 3.4, opacity: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
      />

      {/* radial sparks */}
      {SPARKS.map((_, i) => {
        const angle = (i / SPARKS.length) * Math.PI * 2;
        const dist = 150 + (i % 3) * 24;
        return (
          <motion.span
            key={i}
            aria-hidden
            className="absolute h-2.5 w-2.5 rounded-full"
            style={{
              background: i % 2 ? "var(--accent)" : "var(--location)",
            }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              opacity: 0,
              scale: 0.3,
            }}
            transition={{ duration: 0.95, ease: "easeOut" }}
          />
        );
      })}

      {/* badge */}
      <motion.div
        className="relative flex h-24 w-24 items-center justify-center rounded-full bg-accent text-on-accent shadow-[0_12px_44px_rgba(255,195,0,0.55)]"
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 14 }}
      >
        <Check className="h-12 w-12" strokeWidth={3.2} />
      </motion.div>

      <motion.p
        className="font-display text-3xl font-extrabold text-white"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
      >
        {message}
      </motion.p>
    </motion.div>
  );
}
