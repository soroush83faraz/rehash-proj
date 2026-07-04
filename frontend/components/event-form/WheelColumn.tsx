"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type WheelItem = { value: number; label: string };

const COPIES = 7; // loop mode: buffer copies either side of the middle copy
const MID = Math.floor(COPIES / 2);

/**
 * One iOS-style spinner column. Native scroll + CSS scroll-snap; the centered item
 * is the selection. With `loop`, items repeat and the scroll silently wraps back to
 * the middle copy → an endless wheel that scrolls both ways from the first frame.
 * Emphasis is by POSITION (only the centered row), so duplicated copies never all
 * light up. Reduced-motion → instant snaps.
 *
 * `visibleRows` / `itemHeight` size the column (default 5×40 = 200px); pass a smaller
 * pair (e.g. 3×32) for a compact picker. `fadeColor` tints the top/bottom scroll
 * shadows to match the container background.
 */
export default function WheelColumn({
  items,
  value,
  onChange,
  ariaLabel,
  loop = false,
  visibleRows = 5,
  itemHeight = 40,
  fadeColor = "var(--bg-surface)",
}: {
  items: WheelItem[];
  value: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
  loop?: boolean;
  visibleRows?: number;
  itemHeight?: number;
  fadeColor?: string;
}) {
  const ITEM_H = itemHeight;
  const VISIBLE = visibleRows;
  const PAD = (VISIBLE - 1) / 2;
  const FADE_H = PAD * ITEM_H;

  const ref = useRef<HTMLDivElement | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmatic = useRef(false);
  const seeded = useRef(false);
  const centerRef = useRef(0); // virtual index currently centered
  const [centerV, setCenterV] = useState(0);

  const len = items.length;
  const list = loop ? Array.from({ length: COPIES * len }, (_, i) => items[i % len]) : items;

  const realIndexOf = useCallback(
    (v: number) => {
      const i = items.findIndex((it) => it.value === v);
      return i < 0 ? 0 : i;
    },
    [items]
  );

  const setCenter = useCallback((v: number) => {
    centerRef.current = v;
    setCenterV(v);
  }, []);

  const scrollToVirtual = useCallback(
    (vIndex: number, smooth: boolean) => {
      const el = ref.current;
      if (!el) return;
      const reduce =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      programmatic.current = true;
      setCenter(vIndex);
      el.scrollTo({ top: vIndex * ITEM_H, behavior: smooth && !reduce ? "smooth" : "auto" });
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(
        () => {
          programmatic.current = false;
        },
        smooth && !reduce ? 320 : 60
      );
    },
    [setCenter, ITEM_H]
  );

  // seed on the external value; FIRST seed goes to the middle copy so the wheel is
  // immediately infinite in both directions.
  useEffect(() => {
    const real = realIndexOf(value);
    if (loop) {
      let copy = MID;
      if (seeded.current && ref.current) {
        const cur = Math.floor(Math.round(ref.current.scrollTop / ITEM_H) / len);
        if (cur >= 0 && cur < COPIES) copy = cur;
      }
      seeded.current = true;
      scrollToVirtual(copy * len + real, false);
    } else {
      scrollToVirtual(real, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items]);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (el) {
      const v = Math.round(el.scrollTop / ITEM_H);
      if (v !== centerRef.current) setCenter(v);
    }
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const node = ref.current;
      if (!node || programmatic.current) return;
      const vIndex = Math.round(node.scrollTop / ITEM_H);
      const clampedV = Math.min(Math.max(0, vIndex), list.length - 1);
      const real = ((clampedV % len) + len) % len;

      if (loop) {
        const copy = Math.floor(clampedV / len);
        if (copy <= 0 || copy >= COPIES - 1) {
          programmatic.current = true;
          const newV = MID * len + real;
          node.scrollTop = newV * ITEM_H;
          setCenter(newV);
          requestAnimationFrame(() => (programmatic.current = false));
        }
      }

      const next = items[real]?.value;
      if (next != null && next !== value) onChange(next);
    }, 120);
  }, [items, len, list.length, loop, onChange, setCenter, value, ITEM_H]);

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

  const fade = (dir: "bottom" | "top") =>
    `linear-gradient(to ${dir}, ${fadeColor} 0%, color-mix(in srgb, ${fadeColor} 80%, transparent) 55%, transparent 100%)`;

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
        className="pointer-events-none absolute inset-x-0 z-10 border-y border-accent/50"
        style={{ top: PAD * ITEM_H, height: ITEM_H }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
        style={{ height: FADE_H, background: fade("bottom") }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
        style={{ height: FADE_H, background: fade("top") }}
      />

      <div
        ref={ref}
        onScroll={onScroll}
        className="no-scrollbar h-full overflow-y-auto"
        style={{ scrollSnapType: "y mandatory", scrollbarWidth: "none" }}
      >
        <div style={{ height: PAD * ITEM_H }} />
        {list.map((it, vi) => {
          const active = vi === centerV;
          return (
            <div
              key={vi}
              role="option"
              aria-selected={active}
              onClick={() => {
                scrollToVirtual(vi, true);
                if (it.value !== value) onChange(it.value);
              }}
              className={`flex items-center justify-center tabular-nums transition-[color,font-weight] ${
                active ? "text-subhead font-bold text-content" : "text-body font-medium text-content/75"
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
