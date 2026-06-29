"use client";

import { useCallback, useEffect, useRef } from "react";

export type WheelItem = { value: number; label: string };

const ITEM_H = 40; // px per row
const VISIBLE = 5; // odd → one centered slot
const PAD = (VISIBLE - 1) / 2;
const COPIES = 7; // for loop mode: enough buffer either side of the middle copy
const MID = Math.floor(COPIES / 2);

/**
 * One iOS-style spinner column. Native scroll + CSS scroll-snap; the centered item
 * is the selection. With `loop`, items repeat and the scroll silently wraps back to
 * the middle copy on settle → an endless wheel. Reduced-motion → instant snaps.
 */
export default function WheelColumn({
  items,
  value,
  onChange,
  ariaLabel,
  loop = false,
}: {
  items: WheelItem[];
  value: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
  loop?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmatic = useRef(false);

  const len = items.length;
  const list = loop ? Array.from({ length: COPIES * len }, (_, i) => items[i % len]) : items;

  const realIndexOf = useCallback(
    (v: number) => {
      const i = items.findIndex((it) => it.value === v);
      return i < 0 ? 0 : i;
    },
    [items]
  );

  const scrollToVirtual = useCallback((vIndex: number, smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    programmatic.current = true;
    el.scrollTo({ top: vIndex * ITEM_H, behavior: smooth && !reduce ? "smooth" : "auto" });
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(
      () => {
        programmatic.current = false;
      },
      smooth && !reduce ? 320 : 60
    );
  }, []);

  // center the column on the external value (seed on mount / re-clamp)
  useEffect(() => {
    const real = realIndexOf(value);
    if (loop) {
      const el = ref.current;
      // keep within the current copy if we already have a position, else use middle
      const curCopy = el ? Math.floor(Math.round(el.scrollTop / ITEM_H) / len) : MID;
      const copy = curCopy >= 0 && curCopy < COPIES ? curCopy : MID;
      scrollToVirtual(copy * len + real, false);
    } else {
      scrollToVirtual(real, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items]);

  const handleSettle = useCallback(() => {
    const el = ref.current;
    if (!el || programmatic.current) return;
    const vIndex = Math.round(el.scrollTop / ITEM_H);
    const clampedV = Math.min(Math.max(0, vIndex), list.length - 1);
    const real = ((clampedV % len) + len) % len;

    // loop: if we drifted to an outer copy, jump back to the middle copy silently
    if (loop) {
      const copy = Math.floor(clampedV / len);
      if (copy <= 0 || copy >= COPIES - 1) {
        programmatic.current = true;
        el.scrollTop = (MID * len + real) * ITEM_H;
        requestAnimationFrame(() => (programmatic.current = false));
      }
    }

    const next = items[real]?.value;
    if (next != null && next !== value) onChange(next);
  }, [items, len, list.length, loop, onChange, value]);

  const onScroll = useCallback(() => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(handleSettle, 120);
  }, [handleSettle]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = realIndexOf(value);
    let ni = i;
    if (e.key === "ArrowUp") ni = i - 1;
    else if (e.key === "ArrowDown") ni = i + 1;
    else if (e.key === "PageUp") ni = i - 3;
    else if (e.key === "PageDown") ni = i + 3;
    else return;
    e.preventDefault();
    if (loop) ni = ((ni % len) + len) % len;
    else ni = Math.min(Math.max(0, ni), len - 1);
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
        style={{ scrollSnapType: "y mandatory", scrollbarWidth: "none" }}
      >
        <div style={{ height: PAD * ITEM_H }} />
        {list.map((it, vi) => {
          const active = !programmatic.current && it.value === value;
          return (
            <div
              key={vi}
              role="option"
              aria-selected={active}
              onClick={() => {
                if (loop) scrollToVirtual(vi, true);
                if (it.value !== value) onChange(it.value);
              }}
              className={`flex items-center justify-center tabular-nums transition-colors ${
                active ? "text-subhead font-bold text-content" : "text-body text-content-muted/70"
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
