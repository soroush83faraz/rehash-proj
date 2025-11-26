"use client";

import clsx from "clsx";

type Props = {
  id?: string;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
  center?: boolean;
};

export default function RehashLabel({
  id,
  children,
  className,
  required,
  center = false,
}: Props) {
  return (
    <label
      id={id}
      className={clsx(
        "block text-sm font-medium text-gray-700 mb-1",
        center && "text-center",
        className
      )}
    >
      {children}
      {required && <span className="text-red-500 mr-1">*</span>}
    </label>
  );
}
