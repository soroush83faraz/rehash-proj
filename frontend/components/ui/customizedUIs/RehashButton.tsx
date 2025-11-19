"use client";
import { Button, type ButtonProps } from "@heroui/react";

type RehashButtonProps = {
  isBordered?: boolean;
  customColor: string;
  text: string;
  isFullWidth?: boolean;
  customSize?: string;
} & Omit<ButtonProps, "color" | "variant" | "children">;
export default function RehashButton({
  isBordered = false,
  customColor = "green",
  text,
  isFullWidth = true,
  customSize = "medium",
}: RehashButtonProps) {
  const color: ButtonProps["color"] =
    customColor === "white" ? "primary" : "success";

  var className =
    customColor === "white" ? "bg-white text-black hover:bg-gray-100" : "";

  if (isBordered) {
    className += " border border-black";
  }

  if (customSize === "medium") {
    className += " py-4";
  }
  if (customSize === "small") {
    className += " py-2";
  }
  if (customSize === "large") {
    className += " py-7";
  }
  return (
    <Button color={color} className={className} fullWidth={isFullWidth}>
      {text}
    </Button>
  );
}
