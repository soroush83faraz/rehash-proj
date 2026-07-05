"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { backButtonClasses } from "./RehashBackButton";
import { hasInAppHistory } from "@/store/navHistory";

type Props = {
  /** fallback destination when there is no in-app history (deep link / fresh load) */
  href: string;
  className?: string;
  /** accessible label (the control is icon-only) */
  label?: string;
  /** "surface" on light pages, "glass" over a gradient/dark hero */
  variant?: "surface" | "glass";
};

/**
 * History-aware back control. Goes to the ACTUAL previous page (router.back)
 * when the user has navigated within the app; otherwise navigates to `href` as a
 * sensible fallback. This is why the same visual control lives on every app bar:
 * back no longer jumps to a hardcoded page (e.g. home) when it shouldn't.
 */
export default function RehashBackLink({
  href,
  className = "",
  label = "بازگشت",
  variant = "surface",
}: Props) {
  const router = useRouter();

  const onBack = () => {
    if (hasInAppHistory()) router.back();
    else router.push(href);
  };

  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={label}
      className={`${backButtonClasses(variant)} ${className}`}
    >
      <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
    </button>
  );
}
