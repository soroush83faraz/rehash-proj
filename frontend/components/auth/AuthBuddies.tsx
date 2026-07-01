"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useAuthMood } from "./AuthMood";

/**
 * The Rehash auth troupe — four playful geometric characters that watch the
 * cursor, glance at each other when you start typing, lean DOWN toward the form
 * (which sits below them) to peek at what you type, and (the tall gold one)
 * sneakily peek when you reveal your password. Ported from the animated-
 * characters reference the owner liked, recolored to the Golden Twilight palette
 * (bright fills so they pop on the dark aurora).
 *
 * Motion note: in the original the form was to the RIGHT so characters slid
 * sideways. Here the form is BELOW, so the "lean" is a downward dip + look-down —
 * no horizontal translate (which used to shove them into each other).
 */

// Illustration palette — bright, in-family (gold / blue / cyan), reads on dark.
const C = {
  gold: "#FFC300",
  sky: "#4EA8DE",
  cyan: "#22D3EE",
  cream: "#FFE08A",
  ink: "#0B1B34",
};

type Look = { x: number; y: number };

// ---- a bare pupil (dome & smiley characters) ----
function Pupil({
  size,
  color = C.ink,
  maxDistance = 5,
  mouse,
  track = true,
  force,
}: {
  size: number;
  color?: string;
  maxDistance?: number;
  mouse: Look | null;
  track?: boolean;
  force?: Look;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const compute = (): Look => {
    if (force) return force;
    if (!track || !ref.current || !mouse) return { x: 0, y: 0 };
    const r = ref.current.getBoundingClientRect();
    const dx = mouse.x - (r.left + r.width / 2);
    const dy = mouse.y - (r.top + r.height / 2);
    const dist = Math.min(Math.hypot(dx, dy), maxDistance);
    const a = Math.atan2(dy, dx);
    return { x: Math.cos(a) * dist, y: Math.sin(a) * dist };
  };
  const p = compute();
  return (
    <div
      ref={ref}
      className="rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        transform: `translate(${p.x}px, ${p.y}px)`,
        transition: "transform 0.1s ease-out",
      }}
    />
  );
}

// ---- a full eyeball with white sclera + blink (tall characters) ----
function EyeBall({
  size,
  pupilSize,
  maxDistance = 8,
  pupilColor = C.ink,
  blinking = false,
  mouse,
  track = true,
  force,
}: {
  size: number;
  pupilSize: number;
  maxDistance?: number;
  pupilColor?: string;
  blinking?: boolean;
  mouse: Look | null;
  track?: boolean;
  force?: Look;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const compute = (): Look => {
    if (force) return force;
    if (!track || !ref.current || !mouse) return { x: 0, y: 0 };
    const r = ref.current.getBoundingClientRect();
    const dx = mouse.x - (r.left + r.width / 2);
    const dy = mouse.y - (r.top + r.height / 2);
    const dist = Math.min(Math.hypot(dx, dy), maxDistance);
    const a = Math.atan2(dy, dx);
    return { x: Math.cos(a) * dist, y: Math.sin(a) * dist };
  };
  const p = compute();
  return (
    <div
      ref={ref}
      className="flex items-center justify-center rounded-full transition-all duration-150"
      style={{
        width: size,
        height: blinking ? 2 : size,
        backgroundColor: "#fff",
        overflow: "hidden",
      }}
    >
      {!blinking && (
        <div
          className="rounded-full"
          style={{
            width: pupilSize,
            height: pupilSize,
            backgroundColor: pupilColor,
            transform: `translate(${p.x}px, ${p.y}px)`,
            transition: "transform 0.1s ease-out",
          }}
        />
      )}
    </div>
  );
}

/** random blink loop (paused under reduced-motion) */
function useBlink(active: boolean, seed: number) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!active) return;
    let a: ReturnType<typeof setTimeout>;
    let b: ReturnType<typeof setTimeout>;
    const loop = (first = false) => {
      a = setTimeout(
        () => {
          setBlink(true);
          b = setTimeout(() => {
            setBlink(false);
            loop();
          }, 150);
        },
        first ? 500 + seed * 700 : Math.random() * 4000 + 3000
      );
    };
    loop(true);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [active, seed]);
  return blink;
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));

type AuthBuddiesProps = {
  /** show a soft ground-shadow (welcome screen, where they stand free) */
  standing?: boolean;
  /** scale the whole troupe */
  scale?: number;
};

export default function AuthBuddies({
  standing = false,
  scale = 1,
}: AuthBuddiesProps) {
  const reduce = useReducedMotion();
  const mood = useAuthMood();
  const s = scale;
  const px = (n: number) => n * s;

  // mood → interaction states
  const typing = !!mood.focused && mood.secret === "off"; // a text field is focused
  const pwHidden = mood.secret === "hidden";
  const reveal = mood.secret === "revealed";
  const active = typing || pwHidden; // lean DOWN toward the form & watch it
  const idle = !active && !reveal;

  // single cursor tracker (null on touch → characters rest)
  const [mouse, setMouse] = useState<Look | null>(null);
  const raf = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (reduce) return;
    const onMove = (e: MouseEvent) => {
      if (raf.current) return;
      const { clientX, clientY } = e;
      raf.current = requestAnimationFrame(() => {
        raf.current = undefined;
        setMouse({ x: clientX, y: clientY });
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [reduce]);
  const track = !reduce && mouse != null;

  // brief "look at each other" when typing starts
  const [together, setTogether] = useState(false);
  useEffect(() => {
    if (reduce) return;
    if (typing) {
      setTogether(true);
      const t = setTimeout(() => setTogether(false), 800);
      return () => clearTimeout(t);
    }
    setTogether(false);
  }, [typing, reduce]);

  // the tall one sneaks periodic peeks while the password is revealed
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (reduce || !reveal) {
      setPeek(false);
      return;
    }
    let hide: ReturnType<typeof setTimeout>;
    const show = setTimeout(() => {
      setPeek(true);
      hide = setTimeout(() => setPeek(false), 800);
    }, Math.random() * 2500 + 1500);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [reveal, peek, reduce]);

  // idle liveliness — every few seconds a random one does a little hop + wiggle
  // (so they don't feel useless on touch, where there's no cursor to follow)
  const [hop, setHop] = useState(-1);
  useEffect(() => {
    if (reduce || !idle) {
      setHop(-1);
      return;
    }
    let up: ReturnType<typeof setTimeout>;
    let down: ReturnType<typeof setTimeout>;
    let next: ReturnType<typeof setTimeout>;
    const loop = () => {
      up = setTimeout(() => {
        setHop(Math.floor(Math.random() * 4));
        down = setTimeout(() => {
          setHop(-1);
          next = setTimeout(loop, 500);
        }, 1100);
      }, Math.random() * 1600 + 1500);
    };
    loop();
    return () => {
      clearTimeout(up);
      clearTimeout(down);
      clearTimeout(next);
    };
  }, [reduce, idle]);
  // the "nudging" character gives a gentle downward nod toward the form
  const gy = (i: number) => (hop === i ? px(7) : 0);

  // On touch (no cursor) they can't follow anything — so instead of everyone
  // staring at random spots, ONE at a time (the `hop` picker) glances down at
  // the form to draw your eye there; the rest look straight ahead. On desktop
  // (cursor present) this yields to normal cursor tracking.
  const idleForce = (md: number, i: number): Look | undefined => {
    if (track || !idle) return undefined;
    return hop === i ? { x: 0, y: md } : { x: 0, y: 0 };
  };

  const goldBlink = useBlink(!reduce, 0);
  const skyBlink = useBlink(!reduce, 1);

  // per-character gentle cursor lean (idle only), 0 on touch → upright
  const goldRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const cyanRef = useRef<HTMLDivElement>(null);
  const creamRef = useRef<HTMLDivElement>(null);
  const calc = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (!ref.current || !mouse) return { faceX: 0, faceY: 0, skew: 0 };
    const r = ref.current.getBoundingClientRect();
    const dx = mouse.x - (r.left + r.width / 2);
    const dy = mouse.y - (r.top + r.height / 3);
    return {
      faceX: clamp(dx / 16, -14, 14) * 0.7,
      faceY: clamp(dy / 22, -12, 12) * 0.7,
      skew: clamp(-dx / 80, -9, 9), // lean toward the cursor (left/right)
    };
  };
  const gold = calc(goldRef);
  const sky = calc(skyRef);
  const cyan = calc(cyanRef);
  const cream = calc(creamRef);

  // body transform: reveal → stand tall; active → dip DOWN toward the form
  // (no horizontal translate); idle → gentle cursor skew.
  const dip = px(8);
  const dipS = px(5);
  const bodyGold = reveal
    ? "skewX(0deg)"
    : active
    ? `skewX(-8deg) translateY(${dip}px)`
    : `skewX(${gold.skew}deg) translateY(${gy(1)}px)`;
  const bodySky = reveal
    ? "skewX(0deg)"
    : active
    ? `skewX(4deg) translateY(${dip}px)`
    : `skewX(${sky.skew}deg) translateY(${gy(2)}px)`;
  const bodyCyan = reveal
    ? "skewX(0deg)"
    : active
    ? `translateY(${dipS}px)`
    : `skewX(${cyan.skew}deg) translateY(${gy(0)}px)`;
  const bodyCream = reveal
    ? "skewX(0deg)"
    : active
    ? `translateY(${dipS}px)`
    : `skewX(${cream.skew}deg) translateY(${gy(3)}px)`;

  // whole-troupe reaction to submit result
  const troupeAnim =
    mood.status === "success"
      ? { y: reduce ? 0 : [0, -18, 0, -8, 0] }
      : mood.status === "error"
      ? { x: reduce ? 0 : [0, -9, 9, -6, 6, 0] }
      : { x: 0, y: 0 };

  // eye-container offset: subtle cursor follow when idle, tiny dip when active
  const eyeShift = (fx: number, fy: number) =>
    idle ? { x: fx, y: fy } : { x: 0, y: active ? 2 : 0 };

  return (
    <motion.div
      aria-hidden
      className="relative mx-auto"
      style={{ width: px(300), height: px(168) }}
      animate={troupeAnim}
      transition={{ duration: 0.7, ease: "easeInOut" }}
    >
      {standing && (
        <span
          className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
          style={{
            bottom: px(-8),
            width: px(240),
            height: px(16),
            background: "rgba(0,8,20,0.35)",
            filter: "blur(4px)",
          }}
        />
      )}

      {/* ── CYAN dome (front-left) ── */}
      <div
        ref={cyanRef}
        className="absolute bottom-0 transition-all duration-500 ease-out"
        style={{
          left: 0,
          width: px(150),
          height: px(94),
          background: C.cyan,
          borderRadius: `${px(75)}px ${px(75)}px ${px(6)}px ${px(6)}px`,
          zIndex: 3,
          transform: bodyCyan,
          transformOrigin: "bottom center",
        }}
      >
        <div
          className="absolute flex transition-all duration-300 ease-out"
          style={{
            gap: px(20),
            left: px(54 + eyeShift(cyan.faceX, cyan.faceY).x),
            top: px(58 + eyeShift(cyan.faceX, cyan.faceY).y),
          }}
        >
          {[0, 1].map((i) => (
            <Pupil
              key={i}
              size={px(10)}
              maxDistance={px(6)}
              mouse={mouse}
              track={track}
              force={
                reveal
                  ? { x: px(-5), y: px(-4) }
                  : active
                  ? { x: 0, y: px(4) }
                  : idleForce(px(6), 0)
              }
            />
          ))}
        </div>
      </div>

      {/* ── GOLD tall (back, the star that leans in) ── */}
      <div
        ref={goldRef}
        className="absolute bottom-0 transition-all duration-500 ease-out"
        style={{
          left: px(62),
          width: px(100),
          height: active ? px(158) : px(150),
          background: C.gold,
          borderRadius: `${px(14)}px ${px(14)}px ${px(6)}px ${px(6)}px`,
          zIndex: 1,
          transform: bodyGold,
          transformOrigin: "bottom center",
        }}
      >
        <div
          className="absolute flex transition-all duration-300 ease-out"
          style={{
            gap: px(16),
            left: px(24 + eyeShift(gold.faceX, gold.faceY).x),
            top: px(40 + eyeShift(gold.faceX, gold.faceY).y),
          }}
        >
          {[0, 1].map((i) => (
            <EyeBall
              key={i}
              size={px(16)}
              pupilSize={px(6.5)}
              maxDistance={px(6)}
              blinking={goldBlink}
              mouse={mouse}
              track={track}
              force={
                reveal
                  ? peek
                    ? { x: px(4), y: px(4) }
                    : { x: px(-4), y: px(-4) }
                  : together
                  ? { x: px(4), y: px(2) }
                  : active
                  ? { x: 0, y: px(4) }
                  : idleForce(px(6), 1)
              }
            />
          ))}
        </div>
      </div>

      {/* ── SKY tall (middle, glances at the gold) ── */}
      <div
        ref={skyRef}
        className="absolute bottom-0 transition-all duration-500 ease-out"
        style={{
          left: px(160),
          width: px(72),
          height: px(116),
          background: C.sky,
          borderRadius: `${px(10)}px ${px(10)}px ${px(6)}px ${px(6)}px`,
          zIndex: 2,
          transform: bodySky,
          transformOrigin: "bottom center",
        }}
      >
        <div
          className="absolute flex transition-all duration-300 ease-out"
          style={{
            gap: px(12),
            left: px(16 + eyeShift(sky.faceX, sky.faceY).x),
            top: px(30 + eyeShift(sky.faceX, sky.faceY).y),
          }}
        >
          {[0, 1].map((i) => (
            <EyeBall
              key={i}
              size={px(13)}
              pupilSize={px(5.5)}
              maxDistance={px(5)}
              blinking={skyBlink}
              mouse={mouse}
              track={track}
              force={
                reveal
                  ? { x: px(-4), y: px(-4) }
                  : together
                  ? { x: px(-4), y: px(2) }
                  : active
                  ? { x: 0, y: px(3) }
                  : idleForce(px(5), 2)
              }
            />
          ))}
        </div>
      </div>

      {/* ── CREAM tall (front-right, with a smile) ── */}
      <div
        ref={creamRef}
        className="absolute bottom-0 transition-all duration-500 ease-out"
        style={{
          left: px(204),
          width: px(80),
          height: px(94),
          background: C.cream,
          borderRadius: `${px(40)}px ${px(40)}px ${px(6)}px ${px(6)}px`,
          zIndex: 4,
          transform: bodyCream,
          transformOrigin: "bottom center",
        }}
      >
        <div
          className="absolute flex transition-all duration-300 ease-out"
          style={{
            gap: px(14),
            left: px(22 + eyeShift(cream.faceX, cream.faceY).x),
            top: px(30 + eyeShift(cream.faceX, cream.faceY).y),
          }}
        >
          {[0, 1].map((i) => (
            <Pupil
              key={i}
              size={px(9)}
              maxDistance={px(6)}
              mouse={mouse}
              track={track}
              force={
                reveal
                  ? { x: px(-5), y: px(-4) }
                  : active
                  ? { x: 0, y: px(4) }
                  : idleForce(px(6), 3)
              }
            />
          ))}
        </div>
        {/* a jet-black mustache (SVG Repo #49756) */}
        <svg
          className="absolute transition-all duration-300 ease-out"
          viewBox="0 145 490.444 185"
          style={{
            width: px(44),
            height: px(17),
            left: px(18 + eyeShift(cream.faceX, cream.faceY).x),
            top: px(54 + eyeShift(cream.faceX, cream.faceY).y),
          }}
        >
          <path
            d="M480.986,215.947c-1.4,1.1-2.9,2.2-4.5,3.3l0,0l0,0c-7.9,5.1-18.5,9.2-32.8,9.9c-41.3,2.1-77.6-68.9-135.5-66c-14.8,0.7-35.3,4.3-63,31.8c-27.7-27.6-48.1-31.1-63-31.8c-57.9-2.9-94.2,68.1-135.5,66c-14.3-0.7-25-4.8-32.8-9.9l0,0l0,0c-1.6-1.1-3.1-2.2-4.5-3.3c-13.2-8.4-8.9,7.2-8,10.3c12.1,37.3,43.3,97.1,119.7,100.9c60.8,3.1,102.7-24.7,124.1-55.4c21.4,30.6,63.3,58.4,124.1,55.4c76.4-3.8,107.6-63.6,119.7-100.9C489.986,223.147,494.286,207.547,480.986,215.947z"
            fill="#000000"
          />
        </svg>
      </div>
    </motion.div>
  );
}
