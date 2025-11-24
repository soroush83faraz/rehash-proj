"use client";

import React from "react";
import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  size?: "md" | "sm";
  className?: string;
};

export default function RehashSubtitle({
  children,
  size = "md",
  className,
}: Props) {
  const sizeClasses = {
    md: "text-lg",
    sm: "text-base",
  };

  return (
    <h2
      className={clsx(
        "text-gray-600 font-medium leading-relaxed",
        sizeClasses[size],
        className
      )}
    >
      {children}
    </h2>
  );
}
