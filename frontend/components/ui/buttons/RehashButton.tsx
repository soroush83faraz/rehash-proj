"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "@heroui/react";

type RehashButtonProps = {
  isBordered?: boolean;
  customColor?: string;
  text: string;
  isFullWidth?: boolean;
  customSize?: "small" | "medium" | "large";
  type?: "button" | "submit";
  form?: string;
  isLoading?: boolean; // external loading (e.g. API)
  disabled?: boolean; // external disable
  cooldownMs?: number; // 👈 new: cooldown duration in ms
} & Omit<ButtonProps, "color" | "variant" | "children">;

export default function RehashButton({
  isBordered = false,
  customColor = "green",
  text,
  isFullWidth = true,
  customSize = "medium",
  type = "button",
  form,
  isLoading = false,
  disabled,
  cooldownMs,
  ...rest
}: RehashButtonProps) {
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const color: ButtonProps["color"] =
    customColor === "white" ? "default" : "primary";

  let className =
    customColor === "white"
      ? "bg-surface! text-content border border-line hover:bg-content/5"
      : "";

  if (isBordered) className += " border border-black";

  if (customSize === "small") className += " py-2";
  if (customSize === "medium") className += " py-4";
  if (customSize === "large") className += " py-7";

  // pull out original onClick so we can wrap it
  const { onClick, ...buttonRest } = rest;

  const effectiveLoading = isLoading || isCoolingDown;
  const effectiveDisabled = effectiveLoading || disabled;

  const handleClick: ButtonProps["onClick"] = async (event) => {
    // if already loading/cooling/disabled → ignore further clicks
    if (effectiveDisabled) {
      event.preventDefault();
      return;
    }

    // start cooldown (e.g. 3000ms)
    if (cooldownMs && cooldownMs > 0) {
      setIsCoolingDown(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setIsCoolingDown(false);
      }, cooldownMs);
    }

    // call the original onClick (can be sync or async)
    if (onClick) {
      const result = (onClick as any)(event);
      if (result instanceof Promise) {
        await result;
      }
    }
  };

  return (
    <Button
      color={color}
      className={className}
      fullWidth={isFullWidth}
      type={type}
      form={form}
      isLoading={effectiveLoading} // 👈 spinner during cooldown or external loading
      isDisabled={effectiveDisabled} // 👈 unclickable during cooldown or external loading
      onClick={handleClick}
      {...buttonRest}
    >
      {text}
    </Button>
  );
}
