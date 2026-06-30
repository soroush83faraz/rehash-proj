"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";
import LivingPin from "@/components/ui/brand/LivingPin";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

type AuthShellProps = {
  /** big greeting headline shown under the brand (content-design: warm) */
  title: string;
  subtitle?: string;
  /** brand glyph inside the Living Pin (gold). Defaults to a location pin. */
  icon?: React.ReactNode;
  /** capacity-arc fill for the pin (purely decorative here) */
  pinFill?: number;
  /** back affordance — pass a href OR an onClick */
  backHref?: string;
  onBack?: () => void;
  /** the form / step content that lives on the rising light sheet */
  children: React.ReactNode;
};

export default function AuthShell({
  title,
  subtitle,
  icon,
  pinFill = 0.7,
  backHref,
  onBack,
  children,
}: AuthShellProps) {
  const reduce = useReducedMotion();

  const Back = () => {
    if (backHref) {
      return (
        <div className="absolute right-4 top-4 z-20">
          <RehashBackLink href={backHref} variant="glass" />
        </div>
      );
    }
    if (onBack) {
      return (
        <div className="absolute right-4 top-4 z-20">
          <RehashBackButton onClick={onBack} variant="glass" />
        </div>
      );
    }
    return null;
  };

  return (
    <main
      dir="rtl"
      className="relative flex min-h-dvh flex-col overflow-hidden"
      style={{ background: "var(--grad-twilight)" }}
    >
      {/* soft gold bloom behind the brand */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[28%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "var(--accent)", opacity: 0.12, filter: "blur(90px)" }}
      />

      <Back />

      {/* Brand + greeting */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-6 pt-16 text-center">
        <LivingPin size={88} fill={pinFill} groundRing>
          {icon ?? <MapPin className="h-10 w-10" strokeWidth={2.4} />}
        </LivingPin>

        <div className="space-y-2">
          <p className="font-display text-2xl font-extrabold tracking-tight text-white">
            Rehash
          </p>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
            className="font-display text-3xl font-extrabold leading-tight text-white"
          >
            {title}
          </motion.h1>
          {subtitle && (
            <p className="mx-auto max-w-xs leading-relaxed text-white/70">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Rising light sheet with the form */}
      <motion.section
        initial={reduce ? false : { y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
        className="relative z-10 mx-auto w-full max-w-md rounded-t-[32px] bg-surface px-6 pt-7 pb-[calc(env(safe-area-inset-bottom)+1.75rem)] shadow-[0_-12px_44px_rgba(0,8,20,0.45)]"
      >
        {children}
      </motion.section>
    </main>
  );
}
