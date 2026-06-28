"use client";

import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  className?: string;
};

export default function RehashDescription({ children, className }: Props) {
  return (
    <p
      className={clsx("text-sm text-content-muted leading-relaxed mb-3", className)}
    >
      {children}
    </p>
  );
}
