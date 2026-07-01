"use client";

import React, { useId, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Check, AlertCircle } from "lucide-react";
import { useAuthMood } from "./AuthMood";

export type AuthFieldProps = {
  name: string;
  label: string;
  type?: "text" | "password" | "email";
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  icon?: React.ReactNode;
  error?: string | null;
  touched?: boolean;
  /** show a success check when filled + valid */
  valid?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  /** LTR input (emails / phone numbers) inside the RTL page */
  ltr?: boolean;
};

export default function AuthField({
  name,
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  icon,
  error,
  touched,
  valid,
  autoComplete,
  inputMode,
  ltr,
}: AuthFieldProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const mood = useAuthMood();
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);

  const isPassword = type === "password";

  const handleFocus = () => {
    setFocused(true);
    mood.setFocused(name);
    if (isPassword) mood.setSecret(show ? "revealed" : "hidden");
  };

  const handleBlur = () => {
    setFocused(false);
    if (isPassword) mood.setSecret("off");
    mood.setFocused(null);
    onBlur?.();
  };

  const toggleShow = () => {
    const next = !show;
    setShow(next);
    if (isPassword && focused) mood.setSecret(next ? "revealed" : "hidden");
  };
  const floated = focused || value.length > 0;
  const showError = !!error && !!touched;
  const showValid = !!valid && value.length > 0 && !showError;
  const inputType = isPassword ? (show ? "text" : "password") : type;

  const accentBorder = showError
    ? "var(--danger)"
    : focused
    ? "var(--accent)"
    : "var(--line)";
  const glow = showError
    ? "0 0 0 4px rgba(250,82,82,0.15)"
    : focused
    ? "0 0 0 4px rgba(255,195,0,0.18)"
    : "0 0 0 0 rgba(0,0,0,0)";
  const labelColor = showError
    ? "var(--danger)"
    : focused
    ? "var(--accent)"
    : "var(--content-muted)";

  return (
    <div className="relative">
      <motion.div
        className="relative flex h-[60px] items-center gap-3 rounded-2xl border-2 px-4"
        style={{ background: "var(--haze)" }}
        animate={{
          borderColor: accentBorder,
          boxShadow: glow,
          x: reduce ? 0 : showError ? [0, -5, 5, -3, 3, 0] : 0,
        }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      >
        {icon && (
          <motion.span
            className="shrink-0"
            animate={{ color: labelColor }}
            transition={{ duration: 0.18 }}
          >
            {icon}
          </motion.span>
        )}

        <input
          id={id}
          name={name}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          autoComplete={autoComplete}
          inputMode={inputMode}
          dir={ltr ? "ltr" : undefined}
          placeholder=""
          aria-invalid={showError}
          className={`h-full flex-1 bg-transparent text-[15px] font-medium text-content outline-none ${
            ltr ? "text-left" : "text-right"
          }`}
        />

        <div className="flex h-5 w-5 shrink-0 items-center justify-center">
          {isPassword ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={toggleShow}
              aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
              className="text-content-muted transition hover:text-content"
            >
              {show ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            </button>
          ) : (
            <AnimatePresence mode="wait">
              {showValid && (
                <motion.span
                  key="ok"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="text-success"
                >
                  <Check className="h-5 w-5" strokeWidth={3} />
                </motion.span>
              )}
              {showError && (
                <motion.span
                  key="err"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="text-danger"
                >
                  <AlertCircle className="h-5 w-5" />
                </motion.span>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* floating label — notches the border (animated bg) so the
            outline never strikes through the text */}
        <motion.label
          htmlFor={id}
          className="pointer-events-none absolute select-none rounded font-medium leading-none"
          initial={false}
          animate={{
            top: floated ? -8 : 18,
            right: floated ? 12 : icon ? 50 : 16,
            fontSize: floated ? 12 : 15,
            color: floated ? labelColor : "var(--content-muted)",
            backgroundColor: floated ? "var(--bg-surface)" : "rgba(0,0,0,0)",
            paddingLeft: floated ? 6 : 0,
            paddingRight: floated ? 6 : 0,
            paddingTop: floated ? 2 : 0,
            paddingBottom: floated ? 2 : 0,
          }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
        >
          {label}
        </motion.label>
      </motion.div>

      <AnimatePresence>
        {showError && (
          <motion.p
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden px-1 pt-1.5 text-xs font-medium text-danger"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
