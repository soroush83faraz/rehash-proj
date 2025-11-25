"use client";

import React from "react";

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
      className={`text-sm text-gray-500 hover:opacity-70 ${className}`}
    >
      &lt; {label}
    </button>
  );
}
