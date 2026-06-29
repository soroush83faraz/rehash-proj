"use client";

import { usePathname } from "next/navigation";
import BottomTabBar from "./BottomTabBar";
import SideRail from "./SideRail";
import { shouldHideChrome } from "./navItems";

/**
 * Mounts the persistent primary navigation (mobile tab bar + desktop side rail)
 * on all logged-in pages. Hidden only on pre-login / onboarding routes.
 */
export default function AppChrome() {
  const pathname = usePathname() || "/";
  if (shouldHideChrome(pathname)) return null;

  return (
    <>
      <BottomTabBar />
      <SideRail />
    </>
  );
}
