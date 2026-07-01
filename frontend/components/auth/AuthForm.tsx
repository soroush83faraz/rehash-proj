"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import AuthField from "./AuthField";
import PasswordStrength from "./PasswordStrength";
import { useAuthMood } from "./AuthMood";

export type Validator = (
  value: string,
  all: Record<string, string>
) => string | null;

export const validators = {
  emailOrPhone: (v: string): string | null => {
    if (!v.trim()) return "ایمیل یا شماره موبایل را وارد کن";
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phone = /^(?:\+98|0)?9\d{9}$/;
    return email.test(v.trim()) || phone.test(v.trim())
      ? null
      : "ایمیل یا شماره موبایل معتبر وارد کن";
  },
  password: (v: string): string | null => {
    if (!v) return "رمز عبور را وارد کن";
    return v.length >= 8 ? null : "رمز عبور حداقل ۸ کاراکتر باشد";
  },
  match:
    (otherKey: string, msg = "رمز عبور و تکرارش یکی نیست"): Validator =>
    (v, all) =>
      v === all[otherKey] ? null : msg,
};

export type AuthFieldDef = {
  name: string;
  label: string;
  type?: "text" | "password" | "email";
  icon?: React.ReactNode;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  ltr?: boolean;
  validate?: Validator;
  strengthMeter?: boolean;
};

type AuthFormProps = {
  fields: AuthFieldDef[];
  submitLabel: string;
  /** return `false` to signal a failed submit (buddies wince) */
  onSubmit: (
    values: Record<string, string>
  ) => void | boolean | Promise<void | boolean>;
  initialValues?: Record<string, string>;
  /** rendered between the fields and the submit button (e.g. a forgot link) */
  aboveButton?: React.ReactNode;
  /** rendered under the submit button (e.g. switch-auth link) */
  footer?: React.ReactNode;
};

export default function AuthForm({
  fields,
  submitLabel,
  onSubmit,
  initialValues,
  aboveButton,
  footer,
}: AuthFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    fields.forEach((f) => {
      v[f.name] = initialValues?.[f.name] ?? "";
    });
    return v;
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const mood = useAuthMood();

  const errors = useMemo(() => {
    const e: Record<string, string | null> = {};
    fields.forEach((f) => {
      e[f.name] = f.validate ? f.validate(values[f.name] ?? "", values) : null;
    });
    return e;
  }, [values, fields]);

  const allValid = fields.every((f) => !errors[f.name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const all: Record<string, boolean> = {};
    fields.forEach((f) => {
      all[f.name] = true;
    });
    setTouched(all);
    if (!allValid) {
      mood.setStatus("error");
      return;
    }
    setSubmitting(true);
    mood.setStatus("submitting");
    try {
      const result = await onSubmit(values);
      mood.setStatus(result === false ? "error" : "success");
    } catch {
      mood.setStatus("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-5" noValidate>
      {fields.map((f) => (
        <div key={f.name}>
          <AuthField
            name={f.name}
            label={f.label}
            type={f.type}
            icon={f.icon}
            autoComplete={f.autoComplete}
            inputMode={f.inputMode}
            ltr={f.ltr}
            value={values[f.name] ?? ""}
            onChange={(v) => setValues((p) => ({ ...p, [f.name]: v }))}
            onBlur={() => setTouched((p) => ({ ...p, [f.name]: true }))}
            error={errors[f.name]}
            touched={touched[f.name]}
            valid={!errors[f.name]}
          />
          {f.strengthMeter && <PasswordStrength value={values[f.name] ?? ""} />}
        </div>
      ))}

      {aboveButton}

      <motion.button
        type="submit"
        disabled={submitting}
        whileTap={{ scale: 0.97 }}
        className="mt-1 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-bold text-on-accent shadow-[0_12px_30px_rgba(255,195,0,0.38)] transition active:brightness-105 disabled:opacity-70"
      >
        {submitting ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-on-accent/30 border-t-on-accent" />
        ) : (
          submitLabel
        )}
      </motion.button>

      {footer}
    </form>
  );
}
