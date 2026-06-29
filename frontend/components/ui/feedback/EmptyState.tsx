"use client";

import React from "react";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import RehashText from "@/components/ui/typography/RehashText";

/**
 * Empty / zero-data state. An invitation to act, not a mood — per the design brief.
 * Pass an icon (Lucide) and an optional action node (e.g. a RehashButton).
 */
export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 px-6 py-12 text-center ${className}`}
    >
      {icon && (
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-haze text-content-muted">
          {icon}
        </div>
      )}
      <RehashTitle size="md">{title}</RehashTitle>
      {description && (
        <RehashText muted className="max-w-xs">
          {description}
        </RehashText>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
