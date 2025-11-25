"use client";

import Link from "next/link";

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
      className={`text-sm text-gray-500 hover:opacity-70 ${className}`}
    >
      &lt; {label}
    </Link>
  );
}
