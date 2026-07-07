"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth";
import { refreshTokenOnce } from "@/lib/api";

/**
 * The auth store is in-memory only, so after a reload there's no access token
 * even when the httpOnly refresh cookie is still valid. On mount we silently
 * exchange the refresh cookie for an access token so gated data (activities,
 * events, profile) loads without forcing a re-login.
 *
 * IMPORTANT: this goes through apiFetch's single-flight `refreshTokenOnce` (NOT
 * a separate fetch), so if the page also fires gated API calls on mount they all
 * share ONE /auth/refresh. Two concurrent refreshes would make the backend's
 * rotation reuse-detection revoke the whole token family and log the user out.
 */
export default function AuthBootstrap() {
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (accessToken) return; // already have one (e.g. just logged in)
    // Fire-and-forget: refreshTokenOnce updates the store on success. On failure
    // it does NOT redirect (only apiFetch does), so a logged-out visitor on a
    // public page is left in place.
    void refreshTokenOnce("bootstrap");
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
