"use client";

import { addToast, type ToastProps } from "@heroui/react";

type RehashToastType = "success" | "error" | "warning" | "info";

type RehashToastOptions = {
  message: string;
  type?: RehashToastType;
};

const colorMap: Record<RehashToastType, ToastProps["color"]> = {
  success: "success",
  error: "danger",
  warning: "warning",
  info: "primary",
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
