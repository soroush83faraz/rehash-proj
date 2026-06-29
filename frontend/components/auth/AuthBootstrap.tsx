"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3004";

/**
 * The auth store is in-memory only, so after a reload there's no access token
 * even when the httpOnly refresh cookie is still valid. On mount we silently
 * exchange the refresh cookie for an access token so gated data (activities,
 * events, profile) loads without forcing a re-login.
 */
export default function AuthBootstrap() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    if (accessToken) return; // already have one (e.g. just logged in)
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (!res.ok) return; // not logged in — leave as-is
        const data = await res.json().catch(() => null);
        if (alive && data?.accessToken) setAuth(data.accessToken, data.user);
      } catch {
        /* offline / no backend — ignore */
      }
    })();
    return () => {
      alive = false;
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
