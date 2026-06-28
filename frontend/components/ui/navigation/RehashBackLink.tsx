"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

type Props = {
  href: string;
  className?: string;
  label?: string;
};

export default function RehashBackLink({
  href,
  className = "",
  label = "بازگشت",
}: Props) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1 py-2 pr-1 text-sm text-content-muted hover:text-content transition-colors ${className}`}
    >
      <ChevronRight className="w-4 h-4" />
      {label}
    </Link>
  );
}
