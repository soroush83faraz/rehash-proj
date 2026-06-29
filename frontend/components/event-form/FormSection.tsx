"use client";

import type { ReactNode } from "react";

/**
 * Titled card wrapper for one form section. Stable id (`fs-<id>`) so a failed
 * submit can scroll the first errored section into view. Premium-minimal: surface
 * card, subtle elevation, generous padding.
 */
export default function FormSection({
  id,
  title,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  title: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`fs-${id}`}
      className="scroll-mt-24 rounded-[var(--radius-lg)] border border-line bg-surface p-5 shadow-elev-1"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-subhead font-semibold text-content">
          {title}
          {required && <span className="text-danger"> *</span>}
        </h2>
        {hint && <span className="text-caption text-content-muted">{hint}</span>}
      </div>

      {children}

      {error && (
        <p role="alert" className="mt-3 text-caption text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
