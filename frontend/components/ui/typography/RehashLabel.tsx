"use client";

import clsx from "clsx";

type Props = {
  children: React.ReactNode;
  className?: string;
  required?: boolean;
};

export default function RehashLabel({ children, className, required }: Props) {
  return (
    <label
      className={clsx(
        "block text-sm font-medium text-gray-700 mb-1",
        className
      )}
    >
      {children}
      {required && <span className="text-red-500 mr-1">*</span>}
    </label>
  );
}
