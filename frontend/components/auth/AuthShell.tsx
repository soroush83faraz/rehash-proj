"use client";

import React from "react";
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

      {/* Greeting + troupe share the space above the sheet as FLEX SIBLINGS, so
          they can never overlap (the old absolute-positioned troupe collided
          with the greeting text on short screens / iPhone SE). On short
          viewports they compress toward the sheet and scale down instead. */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-between gap-2 px-6 pt-9 text-center [@media(max-height:720px)]:pt-5">
        <div className="flex flex-col items-center gap-3 [@media(max-height:760px)]:gap-2">
          <span className="[@media(max-height:640px)]:hidden">
            <LivingPin size={56} fill={pinFill} groundRing>
              {icon ?? <MapPin className="h-7 w-7" strokeWidth={2.4} />}
            </LivingPin>
          </span>

          <div className="space-y-1.5">
            <p className="font-display text-xl font-extrabold tracking-tight text-white [@media(max-height:600px)]:hidden">
              Joino
            </p>
            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
              className="font-display text-3xl font-extrabold leading-tight text-white [@media(max-height:760px)]:text-2xl [@media(max-height:600px)]:text-xl"
            >
              {title}
            </motion.h1>
            {subtitle && (
              <p className="mx-auto max-w-xs text-sm leading-relaxed text-white/70 [@media(max-height:720px)]:hidden">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* the troupe stands on the sheet's top lip (feet tucked behind it) */}
        <div
          aria-hidden
          className="w-full max-w-md origin-bottom -mb-0.5 [@media(max-height:820px)]:scale-90 [@media(max-height:680px)]:scale-[0.72]"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <AuthBuddies scale={0.82} />
          </motion.div>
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
    </AuthMoodProvider>
  );
}
