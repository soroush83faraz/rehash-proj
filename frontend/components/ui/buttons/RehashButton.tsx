"use client";

import { Button, type ButtonProps } from "@heroui/react";

type RehashButtonProps = {
  isBordered?: boolean;
  customColor?: string;
  text?: string;
  isFullWidth?: boolean;
  customSize?: "small" | "medium" | "large";
  type?: "button" | "submit"; // 👈 اضافه شد
  form?: string; // 👈 اضافه شد

  startContent?: React.ReactNode; // ← added
  endContent?: React.ReactNode; // ← optional, future-proof
} & Omit<ButtonProps, "color" | "variant" | "children">;

export default function RehashButton({
  isBordered = false,
  customColor = "green",
  text,
  isFullWidth = true,
  customSize = "medium",
  type = "button",
  form,
  startContent,
  endContent,
  ...rest
}: RehashButtonProps) {
  const color: ButtonProps["color"] =
    customColor === "white" ? "primary" : "success";

  let className =
    customColor === "white" ? "bg-white text-black hover:bg-gray-100" : "";

  if (isBordered) className += " border border-black";

  if (customSize === "small") className += " py-2";
  if (customSize === "medium") className += " py-4";
  if (customSize === "large") className += " py-7";

  return (
    <Button
      color={color}
      className={className}
      fullWidth={isFullWidth}
      type={type}
      form={form}
      startContent={startContent}
      endContent={endContent}
      {...rest}
    >
      {text}
    </Button>
  );
}
