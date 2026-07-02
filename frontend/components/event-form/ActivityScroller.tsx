"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityItem } from "@/store/activities";

const TILE = 168; // px incl. gap — used for center math
const GAP = 16;

/**
 * Non-WebGL fallback for the activity gallery: a horizontal snap-scroller where the
 * card nearest the center is the selection (mirrors CircularGallery's swipe-to-select).
 * Tapping a card scrolls it to center. Centered card scales up.
 */
export default function ActivityScroller({
  items,
  value,
  onChange,
  initialIndex = 0,
}: {
  items: ActivityItem[];
  value: string;
  onChange: (id: string) => void;
  initialIndex?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [centerIdx, setCenterIdx] = useState(initialIndex);

  const centerOf = useCallback((i: number) => {
    const el = ref.current;
    if (!el) return;
    const child = el.children[i + 1] as HTMLElement | undefined; // +1 for leading spacer
    if (!child) return;
    const target = child.offsetLeft - (el.clientWidth - child.clientWidth) / 2;
    el.scrollTo({ left: target, behavior: "smooth" });
  }, []);

  // center the initial / externally-set value once items render
  useEffect(() => {
    const i = items.findIndex((a) => a.id === value);
    const idx = i >= 0 ? i : 0;
    setCenterIdx(idx);
    const el = ref.current;
    if (!el) return;
    const child = el.children[idx + 1] as HTMLElement | undefined;
    if (child) el.scrollLeft = child.offsetLeft - (el.clientWidth - child.clientWidth) / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const onScroll = () => {
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < items.length; i++) {
        const child = el.children[i + 1] as HTMLElement | undefined;
        if (!child) continue;
        const c = child.offsetLeft + child.clientWidth / 2;
        const dist = Math.abs(c - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      setCenterIdx(best);
      if (items[best] && items[best].id !== value) onChange(items[best].id);
    }, 110);
  };

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className="no-scrollbar flex h-full items-center overflow-x-auto"
      style={{ scrollSnapType: "x mandatory", gap: GAP }}
    >
      <div className="shrink-0" style={{ width: "calc(50% - 76px)" }} />
      {items.map((a, i) => {
        const active = i === centerIdx;
        return (
          <button
            type="button"
            key={a.id}
            onClick={() => centerOf(i)}
            style={{ width: TILE - GAP, scrollSnapAlign: "center" }}
            className={`relative shrink-0 overflow-hidden rounded-[var(--radius-lg)] transition-all duration-[var(--dur-base)] ${
              active ? "scale-100 ring-2 ring-accent" : "scale-[0.86] opacity-70 ring-1 ring-line"
            }`}
          >
            <div className="relative w-full" style={{ aspectRatio: "1054 / 1492" }}>
              {a.showcaseImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.showcaseImageUrl} alt={a.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-haze">
                  <ActivityIcon type={a.id as never} className="h-10 w-10 text-content-muted" />
                </div>
              )}
              {active && (
                <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-on-accent shadow-elev-1">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-6">
                <span className="line-clamp-1 text-label font-bold text-white">{a.name}</span>
              </div>
            </div>
          </button>
        );
      })}
      <div className="shrink-0" style={{ width: "calc(50% - 76px)" }} />
    </div>
  );
}
