"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { Button } from "@heroui/react";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Button
      isIconOnly
      radius="full"
      variant="solid"
      aria-label="تغییر روشنایی"
      onPress={() => setTheme(isDark ? "light" : "dark")}
      className="bg-surface! text-content shadow-lg border border-line"
    >
      {isDark ? (
        <Sun className="w-5 h-5 text-gold-500" />
      ) : (
        <Moon className="w-5 h-5 text-content" />
      )}
    </Button>
  );
}
