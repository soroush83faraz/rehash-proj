"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";
import LivingPin from "@/components/ui/brand/LivingPin";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import AuroraBackground from "./AuroraBackground";
import AuthBuddies from "./AuthBuddies";
import { AuthMoodProvider } from "./AuthMood";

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
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetTop, setSheetTop] = useState<number | null>(null);

  // Anchor the pin-buddies to the top lip of the rising sheet so they peek over
  // it. offsetTop ignores the sheet's entry transform, so it stays stable.
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const measure = () => setSheetTop(el.offsetTop);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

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
    <AuthMoodProvider>
    <main
      dir="rtl"
      className="relative flex min-h-dvh flex-col overflow-hidden"
    >
      <AuroraBackground />

      <Back />

      {/* Brand + greeting (compact — the troupe is the hero below) */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-start gap-4 px-6 pt-10 text-center">
        <LivingPin size={56} fill={pinFill} groundRing>
          {icon ?? <MapPin className="h-7 w-7" strokeWidth={2.4} />}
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

      {/* The troupe stands on the sheet's top lip (behind the greeting text) */}
      {sheetTop != null && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-[5] flex justify-center px-6"
          style={{ top: sheetTop }}
        >
          {/* static wrapper stands them on the lip; motion.div only fades in
              (keeping framer's transform off the translate we depend on) */}
          <div className="w-full max-w-md -translate-y-[calc(100%-2px)]">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <AuthBuddies scale={0.82} />
            </motion.div>
          </div>
        </div>
      )}

      {/* Rising light sheet with the form */}
      <motion.section
        ref={sheetRef}
        initial={reduce ? false : { y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
        className="relative z-10 mx-auto w-full max-w-md rounded-t-[32px] bg-surface px-6 pt-7 pb-[calc(env(safe-area-inset-bottom)+1.75rem)] shadow-[0_-12px_44px_rgba(0,8,20,0.45)]"
      >
        {children}
      </motion.section>
    </main>
    </AuthMoodProvider>
  );
}
