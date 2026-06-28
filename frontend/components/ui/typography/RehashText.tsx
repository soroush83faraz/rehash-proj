"use client";

import React from "react";
import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  size?: "md" | "sm" | "xs";
  className?: string;
  muted?: boolean;
};

export default function RehashText({
  children,
  size = "md",
  className,
  muted = false,
}: Props) {
  const sizeClasses = {
    md: "text-base",
    sm: "text-sm",
    xs: "text-xs",
  };

  return (
    <p
      className={clsx(
        sizeClasses[size],
        muted ? "text-content-muted" : "text-content",
        "leading-relaxed",
        className
      )}
    >
      {children}
    </p>
  );
}
