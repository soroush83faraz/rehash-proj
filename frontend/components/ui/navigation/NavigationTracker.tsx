"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordPath } from "@/store/navHistory";

/**
 * Invisible global tracker: records each committed pathname so back controls
 * (RehashBackLink) can tell whether there is real in-app history to go back to.
 * Mounted once at the app root.
 */
export default function NavigationTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) recordPath(pathname);
  }, [pathname]);
  return null;
}
