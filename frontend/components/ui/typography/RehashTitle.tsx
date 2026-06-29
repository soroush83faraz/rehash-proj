"use client";

import React from "react";
import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  size?: "xl" | "lg" | "md";
  className?: string;
};

export default function RehashTitle({
  children,
  size = "xl",
  className,
}: Props) {
  const sizeClasses = {
    xl: "text-3xl font-extrabold",
    lg: "text-2xl font-bold",
    md: "text-xl font-semibold",
  };

  return (
    <h1
      className={clsx(
        // Gandom display face (--font-display) carries the brand personality on headings
        "font-display text-content leading-snug tracking-tight",
        sizeClasses[size],
        className
      )}
    >
      {children}
    </h1>
  );
}
