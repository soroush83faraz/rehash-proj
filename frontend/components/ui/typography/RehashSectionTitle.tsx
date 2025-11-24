"use client";

import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  className?: string;
};

export default function RehashSectionTitle({ children, className }: Props) {
  return (
    <h2 className={clsx("text-xl font-bold text-gray-900 mb-2", className)}>
      {children}
    </h2>
  );
}
