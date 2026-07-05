"use client";

import { useEffect, useMemo, useRef } from "react";
import { Check } from "lucide-react";
import { ActivityIcon } from "@/components/ui/icons/Icons";

export type RailActivity = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

/**
 * Cheap, endless horizontal rail of activity cards (no WebGL). Native scroll (so
 * it has real momentum + is accessible) looped seamlessly by duplicating the set
 * and repositioning on scroll, plus a gentle auto-drift so the page feels alive.
 * Tap a card to toggle it — selection reads via a white ring + solid check badge
 * + lift (deliberately NOT gold, so it stands out against the gold card art).
 * Auto-drift pauses on interaction and is disabled under prefers-reduced-motion.
 */
export default function EndlessActivityRail({
  items,
  selected,
  onToggle,
  reverse = false,
}: {
  items: RailActivity[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  /** drift direction — alternate per row for a livelier page */
  reverse?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const setRef = useRef<HTMLDivElement | null>(null); // one copy, to measure its width
  const setWidthRef = useRef(0);
  const pausedRef = useRef(false);
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef(0);

  // three identical copies → room to reposition seamlessly in either direction
  const copies = useMemo(() => [0, 1, 2], []);

  // measure one copy's width and start centered on the middle copy
  useEffect(() => {
    const measure = () => {
      const w = setRef.current?.offsetWidth ?? 0;
      setWidthRef.current = w;
      const el = scrollerRef.current;
      if (el && w) el.scrollLeft = w;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [items.length]);

  // seamless loop: when scrolled into the outer copies, jump back by one set
  const onScroll = () => {
    const el = scrollerRef.current;
    const w = setWidthRef.current;
    if (!el || !w) return;
    if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
    else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
  };

  // gentle auto-drift (life) — off under reduced motion, paused while interacting
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduce) return;
    const dir = reverse ? -1 : 1;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const el = scrollerRef.current;
      // mellow drift (~18px/s); rows alternate direction via `reverse`
      if (el && !pausedRef.current) el.scrollLeft += dir * 0.018 * dt;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [reverse]);

  const pause = () => {
    pausedRef.current = true;
    if (idleRef.current) clearTimeout(idleRef.current);
  };
  const resumeSoon = () => {
    if (idleRef.current) clearTimeout(idleRef.current);
    idleRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, 2000);
  };

  return (
    <div className="relative">
      {/* subtle edge fades so cards don't hard-clip at the screen edge */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-canvas/90 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-canvas/90 to-transparent" />

      <div
        ref={scrollerRef}
        dir="ltr"
        onScroll={onScroll}
        onPointerDown={pause}
        onPointerUp={resumeSoon}
        onPointerCancel={resumeSoon}
        onMouseEnter={pause}
        onMouseLeave={resumeSoon}
        onTouchStart={pause}
        onTouchEnd={resumeSoon}
        className="no-scrollbar flex overflow-x-auto overscroll-x-contain py-3"
      >
        {copies.map((c) => (
          <div
            key={c}
            ref={c === 0 ? setRef : undefined}
            className="flex shrink-0 gap-4 pl-4"
          >
            {items.map((a) => {
              const on = selected.has(a.id);
              return (
                <button
                  type="button"
                  key={`${c}-${a.id}`}
                  onClick={() => onToggle(a.id)}
                  aria-pressed={on}
                  aria-label={a.name}
                  className={`group relative w-[176px] shrink-0 overflow-hidden rounded-[var(--radius-lg)] transition-all duration-[var(--dur-base)] active:scale-[0.97] ${
                    on
                      ? "z-[1] scale-[1.03] ring-[3px] ring-white shadow-[0_0_0_1px_rgba(0,0,0,0.25),0_14px_30px_-8px_rgba(255,199,0,0.55)]"
                      : "ring-1 ring-line hover:ring-content/25"
                  }`}
                >
                  <div className="relative w-full" style={{ aspectRatio: "1054 / 1492" }}>
                    {a.showcaseImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={a.showcaseImageUrl}
                        alt=""
                        draggable={false}
                        className="h-full w-full select-none object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-haze">
                        <ActivityIcon type={a.id as never} className="h-10 w-10 text-content-muted" />
                      </div>
                    )}

                    {/* solid NAVY check badge with a white ring — dark-on-gold so it
                        pops off the bright card art instead of blending like gold did.
                        The card art already carries the activity name (no text overlay). */}
                    {on && (
                      <div className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-white shadow-elev-2 ring-2 ring-white">
                        <Check className="h-5 w-5" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
