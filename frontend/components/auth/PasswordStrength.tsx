"use client";

import { motion } from "framer-motion";

function scoreOf(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s += 1;
  return Math.min(s, 4);
}

const META = [
  { label: "", color: "var(--line)" },
  { label: "ضعیف", color: "var(--danger)" },
  { label: "متوسط", color: "var(--warning)" },
  { label: "خوب", color: "var(--accent)" },
  { label: "عالی", color: "var(--success)" },
] as const;

export default function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  const s = scoreOf(value);
  const meta = META[s];

  return (
    <div className="px-1 pt-2">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
          >
            <motion.div
              className="h-full rounded-full"
              initial={false}
              animate={{
                width: i <= s ? "100%" : "0%",
                backgroundColor: meta.color,
              }}
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
            />
          </div>
        ))}
      </div>
      {meta.label && (
        <motion.p
          key={s}
          initial={{ opacity: 0, y: -2 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-1 text-[11px] font-semibold"
          style={{ color: meta.color }}
        >
          قدرت رمز: {meta.label}
        </motion.p>
      )}
    </div>
  );
}
