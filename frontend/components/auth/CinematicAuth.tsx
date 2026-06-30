"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import LivingPin from "@/components/ui/brand/LivingPin";
import AuthField from "./AuthField";
import PasswordStrength from "./PasswordStrength";
import OtpInput from "@/components/ui/forms/OtpInput";
import AuroraBackground from "./AuroraBackground";
import Celebration from "./Celebration";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import type { Validator } from "./AuthForm";

const FA = "۰۱۲۳۴۵۶۷۸۹";
const toFa = (s: string) => s.replace(/[0-9]/g, (d) => FA[Number(d)]);
const fmt = (t: number) =>
  `${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, "0")}`;

type BaseStep = {
  name: string;
  question: string;
  hint?: string;
  /** server action when leaving this step; resolve false to stay */
  submit?: (values: Record<string, string>) => Promise<boolean>;
  /** success on this step → celebration then onSuccess() */
  finish?: boolean;
  nextLabel?: string;
};
type FieldStep = BaseStep & {
  kind: "field";
  label: string;
  type?: "text" | "password" | "email";
  icon?: React.ReactNode;
  inputMode?: "text" | "email" | "tel" | "numeric";
  ltr?: boolean;
  autoComplete?: string;
  validate?: Validator;
  strengthMeter?: boolean;
};
type OtpStep = BaseStep & {
  kind: "otp";
  length?: number;
  resendSeconds?: number;
  onResend: () => void | Promise<void>;
};
export type CinematicStep = FieldStep | OtpStep;

type Props = {
  steps: CinematicStep[];
  icon?: React.ReactNode;
  backHref?: string;
  successMessage: string;
  onSuccess: () => void;
  footer?: React.ReactNode;
  initialValues?: Record<string, string>;
};

function ProgressDots({ total, index }: { total: number; index: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <motion.span
          key={i}
          className="h-2 rounded-full"
          animate={{
            width: i === index ? 22 : 8,
            backgroundColor:
              i <= index ? "var(--accent)" : "rgba(255,255,255,0.25)",
          }}
          transition={{ duration: 0.25 }}
        />
      ))}
    </div>
  );
}

function OtpBody({
  step,
  value,
  onChange,
}: {
  step: OtpStep;
  value: string;
  onChange: (v: string) => void;
}) {
  const len = step.length ?? 6;
  const [seconds, setSeconds] = useState(step.resendSeconds ?? 60);
  const [resetKey, setResetKey] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (seconds === 0) return;
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [seconds]);

  const canResend = seconds === 0 && !resending;
  const handleResend = async () => {
    if (!canResend) return;
    setResending(true);
    await step.onResend();
    onChange("");
    setResetKey((k) => k + 1);
    setSeconds(step.resendSeconds ?? 60);
    setResending(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <OtpInput key={resetKey} length={len} onChange={onChange} />
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={handleResend}
          disabled={!canResend}
          className={`py-2 font-semibold ${
            canResend
              ? "text-gold-400 hover:opacity-80"
              : "cursor-not-allowed text-white/40"
          }`}
        >
          ارسال مجدد کد
        </button>
        <span dir="ltr" className="font-medium text-white/70">
          {toFa(fmt(seconds))}
        </span>
      </div>
    </div>
  );
}

export default function CinematicAuth({
  steps,
  icon,
  backHref,
  successMessage,
  onSuccess,
  footer,
  initialValues,
}: Props) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [values, setValues] = useState<Record<string, string>>(
    initialValues ?? {}
  );
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  const step = steps[index];
  const value = values[step.name] ?? "";
  const error =
    step.kind === "field" && step.validate
      ? step.validate(value, values)
      : null;
  const canAdvance =
    step.kind === "otp" ? value.length === (step.length ?? 6) : !error;

  const completed = index + (canAdvance ? 1 : 0);
  const pinFill = celebrating ? 1 : Math.min(1, completed / steps.length);

  const setVal = (v: string) => setValues((p) => ({ ...p, [step.name]: v }));

  const handleNext = async () => {
    if (busy || celebrating) return;
    setTouched(true);
    if (!canAdvance) return;

    if (step.submit) {
      setBusy(true);
      let ok = false;
      try {
        ok = await step.submit(values);
      } finally {
        setBusy(false);
      }
      if (!ok) return;
    }

    if (step.finish) {
      setCelebrating(true);
      window.setTimeout(() => onSuccess(), reduce ? 300 : 1500);
      return;
    }

    setDir(1);
    setTouched(false);
    setIndex((i) => Math.min(steps.length - 1, i + 1));
  };

  const goBack = () => {
    setDir(-1);
    setTouched(false);
    setIndex((i) => Math.max(0, i - 1));
  };

  const variants = {
    enter: (d: number) => ({ x: reduce ? 0 : d * 64, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: reduce ? 0 : d * -64, opacity: 0 }),
  };

  const nextLabel =
    step.nextLabel ?? (step.finish ? "تأیید" : "بعدی");

  return (
    <main dir="rtl" className="relative min-h-dvh overflow-hidden">
      <AuroraBackground />

      <div className="absolute right-4 top-4 z-30">
        {index > 0 ? (
          <RehashBackButton variant="glass" onClick={goBack} />
        ) : (
          backHref && <RehashBackLink variant="glass" href={backHref} />
        )}
      </div>

      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          {/* brand + progress */}
          <div className="mb-10 flex flex-col items-center gap-5">
            <LivingPin size={84} fill={pinFill} live={celebrating} groundRing>
              {icon}
            </LivingPin>
            <ProgressDots total={steps.length} index={index} />
          </div>

          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={index}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.32, ease: [0.19, 1, 0.22, 1] }}
            >
              <h1 className="text-center font-display text-3xl font-extrabold leading-tight text-white">
                {step.question}
              </h1>
              {step.hint && (
                <p className="mx-auto mt-2 max-w-xs text-center leading-relaxed text-white/70">
                  {step.hint}
                </p>
              )}

              <form
                className="mt-8"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleNext();
                }}
              >
                {step.kind === "field" ? (
                  <>
                    <AuthField
                      name={step.name}
                      label={step.label}
                      type={step.type}
                      icon={step.icon}
                      inputMode={step.inputMode}
                      ltr={step.ltr}
                      autoComplete={step.autoComplete}
                      value={value}
                      onChange={setVal}
                      onBlur={() => setTouched(true)}
                      error={error}
                      touched={touched}
                      valid={!error}
                    />
                    {step.strengthMeter && <PasswordStrength value={value} />}
                  </>
                ) : (
                  <OtpBody step={step} value={value} onChange={setVal} />
                )}

                <motion.button
                  type="submit"
                  disabled={busy || !canAdvance}
                  whileTap={{ scale: 0.97 }}
                  className="mt-7 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-bold text-on-accent shadow-[0_14px_36px_rgba(255,195,0,0.42)] transition active:brightness-105 disabled:opacity-50"
                >
                  {busy ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-on-accent/30 border-t-on-accent" />
                  ) : (
                    nextLabel
                  )}
                </motion.button>
              </form>
            </motion.div>
          </AnimatePresence>

          {index === 0 && footer && (
            <div className="mt-6 text-center">{footer}</div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {celebrating && <Celebration message={successMessage} />}
      </AnimatePresence>
    </main>
  );
}
