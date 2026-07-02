"use client";

import type { ReactNode } from "react";
import RehashBackLink from "./RehashBackLink";
import RehashBackButton from "./RehashBackButton";

type Props = {
  /** page title shown next to the back control (omit for a chrome-only bar) */
  title?: string;
  /** optional second line under the title */
  subtitle?: string;
  /** link-based back (href) … */
  backHref?: string;
  /** … or callback-based back (onClick) */
  onBack?: () => void;
  /** "surface" = frosted bar on normal pages · "glass" = over a dark/gradient hero */
  variant?: "surface" | "glass";
  /** stick to the top on scroll */
  sticky?: boolean;
  /** optional trailing action(s) on the far side */
  right?: ReactNode;
  className?: string;
};

/**
 * Modern top app-bar: a circular back control + page title (and optional
 * subtitle / trailing action) in a slim, optionally-sticky frosted bar. Replaces
 * the bare stand-alone back button across pages. RTL-aware (back sits at the
 * start = right edge).
 */
export default function RehashAppBar({
  title,
  subtitle,
  backHref,
  onBack,
  variant = "surface",
  sticky = false,
  right,
  className = "",
}: Props) {
  const glass = variant === "glass";
  return (
    <header
      className={[
        sticky ? "sticky top-0 z-30" : "",
        "flex items-center gap-3 px-4 py-3",
        glass ? "" : "border-b border-line bg-canvas/85 backdrop-blur-md",
        className,
      ].join(" ")}
    >
      {backHref ? (
        <RehashBackLink href={backHref} variant={variant} />
      ) : onBack ? (
        <RehashBackButton onClick={onBack} variant={variant} />
      ) : null}

      <div className="min-w-0 flex-1">
        {title && (
          <h1 className={`truncate text-heading font-bold ${glass ? "text-white" : "text-content"}`}>
            {title}
          </h1>
        )}
        {subtitle && (
          <p className={`truncate text-caption ${glass ? "text-white/65" : "text-content-muted"}`}>
            {subtitle}
          </p>
        )}
      </div>

      {right}
    </header>
  );
}
