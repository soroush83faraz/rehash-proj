"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Check, Layers } from "lucide-react";
import type { ActivityCategory } from "@/types/event";

const CATS: { id: ActivityCategory | ""; label: string }[] = [
  { id: "", label: "همه دسته‌ها" },
  { id: "SPORTS", label: "ورزشی" },
  { id: "FUN", label: "تفریحی" },
  { id: "INTELLECTUAL", label: "فکری" },
];

/**
 * Drawer-style animated category selector for the map. A single pill button
 * shows the current category; tapping it slides open an animated panel.
 */
export default function MapCategoryPicker({
  value,
  onChange,
  className = "",
}: {
  value: ActivityCategory | "";
  onChange: (v: ActivityCategory | "") => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = CATS.find((c) => c.id === value) ?? CATS[0];
  const hasFilter = value !== "";

  // NOTE: the consumer passes positioning (e.g. `fixed right-4 top-[84px]`),
  // which is itself a positioning context for the absolute dropdown below.
  // Do NOT add `relative` here — combined with `fixed` it collapses to a
  // full-width relative block that covers the map controls.
  return (
    <div className={`w-fit ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex h-10 items-center gap-2 rounded-full border px-4 text-label font-semibold shadow-elev-2 backdrop-blur transition-colors ${
          hasFilter
            ? "border-transparent bg-accent text-on-accent"
            : "border-line bg-surface/90 text-content"
        }`}
      >
        <Layers className="h-4 w-4" />
        {current.label}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.18 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* outside-click backdrop */}
            <button
              type="button"
              aria-label="بستن"
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.19, 1, 0.22, 1] }}
              className="absolute right-0 z-50 mt-2 w-48 origin-top-right rounded-[var(--radius-lg)] border border-line bg-elevated p-1 shadow-elev-3"
            >
              {CATS.map((c) => {
                const active = value === c.id;
                return (
                  <button
                    key={c.id || "all"}
                    type="button"
                    onClick={() => {
                      onChange(c.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 text-right text-label transition-colors ${
                      active ? "bg-accent/15 font-semibold text-content" : "text-content hover:bg-content/5"
                    }`}
                  >
                    {c.label}
                    {active && <Check className="h-4 w-4 text-accent" />}
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
