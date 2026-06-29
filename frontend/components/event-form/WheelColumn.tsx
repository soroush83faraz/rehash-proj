"use client";

import { useCallback, useEffect, useRef } from "react";

export type WheelItem = { value: number; label: string };

const ITEM_H = 40; // px per row
const VISIBLE = 5; // odd → one centered slot
const PAD = (VISIBLE - 1) / 2;

/**
 * One iOS-style spinner column. Native scroll + CSS scroll-snap; the centered
 * item is the selection. Re-settles when `value` changes externally (e.g. day
 * clamps after a month change). Keyboard: ↑/↓ and PageUp/Down. Reduced-motion →
 * instant snap.
 */
export default function WheelColumn({
  items,
  value,
  onChange,
  ariaLabel,
}: {
  items: WheelItem[];
  value: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmatic = useRef(false);

  const indexOfValue = useCallback(
    (v: number) => {
      const i = items.findIndex((it) => it.value === v);
      return i < 0 ? 0 : i;
    },
    [items]
  );

  const scrollToIndex = useCallback((index: number, smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    programmatic.current = true;
    el.scrollTo({ top: index * ITEM_H, behavior: smooth && !reduce ? "smooth" : "auto" });
    // clear the guard after the scroll settles
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      programmatic.current = false;
    }, smooth && !reduce ? 320 : 60);
  }, []);

  // keep the column centered on the external value
  useEffect(() => {
    scrollToIndex(indexOfValue(value), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items]);

  const handleSettle = useCallback(() => {
    const el = ref.current;
    if (!el || programmatic.current) return;
    const index = Math.round(el.scrollTop / ITEM_H);
    const clamped = Math.min(Math.max(0, index), items.length - 1);
    const next = items[clamped]?.value;
    if (next != null && next !== value) onChange(next);
  }, [items, onChange, value]);

  const onScroll = useCallback(() => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(handleSettle, 120);
  }, [handleSettle]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = indexOfValue(value);
    let ni = i;
    if (e.key === "ArrowUp") ni = i - 1;
    else if (e.key === "ArrowDown") ni = i + 1;
    else if (e.key === "PageUp") ni = i - 3;
    else if (e.key === "PageDown") ni = i + 3;
    else return;
    e.preventDefault();
    ni = Math.min(Math.max(0, ni), items.length - 1);
    const next = items[ni]?.value;
    if (next != null && next !== value) onChange(next);
  };

  return (
    <div
      className="relative"
      style={{ height: VISIBLE * ITEM_H }}
      role="listbox"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      {/* center highlight band */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-1 z-10 rounded-[var(--radius-sm)] bg-accent/10"
        style={{ top: PAD * ITEM_H, height: ITEM_H }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 z-10 border-y border-accent/40"
        style={{ top: PAD * ITEM_H, height: ITEM_H }}
      />
      {/* fade top/bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[80px] bg-gradient-to-b from-surface to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[80px] bg-gradient-to-t from-surface to-transparent"
      />

      <div
        ref={ref}
        onScroll={onScroll}
        className="no-scrollbar h-full overflow-y-auto"
        style={{
          scrollSnapType: "y mandatory",
          scrollbarWidth: "none",
        }}
      >
        <div style={{ height: PAD * ITEM_H }} />
        {items.map((it) => {
          const active = it.value === value;
          return (
            <div
              key={it.value}
              role="option"
              aria-selected={active}
              onClick={() => onChange(it.value)}
              className={`flex items-center justify-center tabular-nums transition-colors ${
                active
                  ? "text-subhead font-bold text-content"
                  : "text-body text-content-muted/70"
              }`}
              style={{ height: ITEM_H, scrollSnapAlign: "center", cursor: "pointer" }}
            >
              {it.label}
            </div>
          );
        })}
        <div style={{ height: PAD * ITEM_H }} />
      </div>
    </div>
  );
}
