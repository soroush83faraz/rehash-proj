"use client";

import { addToast, type ToastProps } from "@heroui/react";

type RehashToastType = "success" | "error" | "warning" | "info";

type RehashToastOptions = {
  message: string;
  type?: RehashToastType;
};

// Brand palette, no green: success = gold (primary), info = navy (secondary).
const colorMap: Record<RehashToastType, ToastProps["color"]> = {
  success: "primary",
  error: "danger",
  warning: "warning",
  info: "secondary",
};

export function showRehashToast({
  message,
  type = "info",
}: RehashToastOptions) {
  addToast({
    title: message,
    color: colorMap[type],
    variant: "solid",
    radius: "lg",
    timeout: 3000,
    classNames: {
      base: "font-medium text-sm",
    },
  });
}
