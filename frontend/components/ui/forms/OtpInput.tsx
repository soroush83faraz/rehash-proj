"use client";

import React, { useRef, useState } from "react";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const toFa = (s: string) => s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);

type OtpInputProps = {
  length?: number;
  onChange?: (code: string) => void;
  onComplete?: (code: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
};

/**
 * Segmented one-time-code input. LTR boxes (codes read left-to-right even in
 * an RTL page), Persian-numeral display, auto-advance, backspace nav, and
 * full-code paste. Self-managed; reports the compact code via onChange.
 */
export default function OtpInput({
  length = 6,
  onChange,
  onComplete,
  autoFocus = true,
  disabled = false,
}: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(() =>
    Array(length).fill("")
  );
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const focus = (i: number) =>
    refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const commit = (next: string[]) => {
    setDigits(next);
    const code = next.join("");
    onChange?.(code);
    if (code.length === length && !next.includes("")) onComplete?.(code);
  };

  const handleChange = (i: number, raw: string) => {
    const incoming = raw.replace(/[^0-9]/g, "");
    if (!incoming) return;
    const next = [...digits];
    let idx = i;
    for (const ch of incoming) {
      if (idx >= length) break;
      next[idx] = ch;
      idx += 1;
    }
    commit(next);
    focus(idx >= length ? length - 1 : idx);
  };

  const handleKeyDown = (
    i: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) {
        next[i] = "";
        commit(next);
      } else if (i > 0) {
        next[i - 1] = "";
        commit(next);
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      focus(i + 1);
    } else if (e.key === "ArrowRight") {
      focus(i - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData("text") || "")
      .replace(/[^0-9]/g, "")
      .slice(0, length);
    if (!pasted) return;
    const next = Array(length).fill("");
    for (let k = 0; k < pasted.length; k += 1) next[k] = pasted[k];
    commit(next);
    focus(pasted.length >= length ? length - 1 : pasted.length);
  };

  return (
    <div dir="ltr" className="flex justify-center gap-2" onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          value={digits[i] ? toFa(digits[i]) : ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`رقم ${toFa(String(i + 1))} کد`}
          className={`h-14 w-11 rounded-2xl border-2 bg-haze text-center text-2xl font-bold text-content outline-none transition
            focus:border-accent focus:ring-4 focus:ring-accent/20 disabled:opacity-50
            ${digits[i] ? "border-accent" : "border-line"}`}
        />
      ))}
    </div>
  );
}
