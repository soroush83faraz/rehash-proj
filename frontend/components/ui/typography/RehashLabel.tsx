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
        "block text-sm font-medium text-content mb-1",
        center && "text-center",
        className
      )}
    >
      {children}
      {required && <span className="text-danger mr-1">*</span>}
    </label>
  );
}
