"use client";

import React from "react";
import { ChevronRight } from "lucide-react";

type Props = {
  onClick: () => void;
  className?: string;
  label?: string;
};

export default function RehashBackButton({
  onClick,
  className = "",
  label = "بازگشت",
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 py-2 pr-1 text-sm text-content-muted hover:text-content transition-colors ${className}`}
    >
      <ChevronRight className="w-4 h-4" />
      {label}
    </button>
  );
}
