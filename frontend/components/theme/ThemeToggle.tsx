"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="px-4 py-2 text-sm rounded-lg border 
                 bg-rehash-surfaceLight dark:bg-rehash-surfaceDark
                 text-rehash-textLight dark:text-rehash-textDark
                 border-gray-300 dark:border-gray-700"
    >
      {theme === "dark" ? "☀️ روشن" : "🌙 تاریک"}
    </button>
  );
}
