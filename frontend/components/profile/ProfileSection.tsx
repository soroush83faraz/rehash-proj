"use client";

import type { ReactNode } from "react";

/**
 * A titled profile block: optional heading + trailing action, then content.
 * Mirrors the Section pattern used in EventDetailsCard, kept lightweight.
 */
export default function ProfileSection({
  title,
  right,
  children,
  className = "",
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between gap-2 px-1">
          {title && (
            <h2 className="font-display text-heading font-bold text-content">{title}</h2>
          )}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
