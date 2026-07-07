"use client";

import { useAuthStore } from "@/store/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3004";

const API_DEBUG = process.env.NODE_ENV !== "production";

function uid() {
  return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

// When the session is truly gone (refresh failed / no refresh cookie), send the
// user to welcome — unless they're already on a public/auth page, to avoid loops.
function redirectToWelcome() {
  if (typeof window === "undefined") return;
  const p = window.location.pathname;
  if (p === "/welcome" || p.startsWith("/login") || p.startsWith("/signup")) return;
  window.location.href = "/welcome";
}

async function readErrorPayload(res: Response) {
  const ct = res.headers.get("content-type") || "";
  try {
    if (ct.includes("application/json")) return await res.clone().json();
    return await res.clone().text();
  } catch {
    return null;
  }
}

async function refreshToken(requestId: string) {
  if (API_DEBUG) console.log(`[apiFetch:${requestId}] refresh -> POST /auth/refresh`);

  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) {
    if (API_DEBUG) {
      const err = await readErrorPayload(res);
      console.warn(`[apiFetch:${requestId}] refresh FAILED`, res.status, err);
    }
    useAuthStore.getState().clearAuth();
    redirectToWelcome();
    return false;
  }

  const data = await res.json().catch(() => null);
  if (!data?.accessToken) {
    if (API_DEBUG) console.warn(`[apiFetch:${requestId}] refresh OK but missing accessToken`, data);
    useAuthStore.getState().clearAuth();
    redirectToWelcome();
    return false;
  }

  useAuthStore.getState().setAuth(
    data.accessToken,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useAuthStore.getState().user as any
  );

  if (API_DEBUG) console.log(`[apiFetch:${requestId}] refresh OK`);
  return true;
}

// Single-flight refresh: if many requests get 401 at once, only ONE
// /auth/refresh is sent; the rest await the same promise. On failure, refreshToken
// clears auth exactly once. No recursion: retries below use a raw fetch, and each
// apiFetch attempts a refresh at most once, so there is no retry loop.
let refreshInFlight: Promise<boolean> | null = null;

function refreshTokenOnce(requestId: string): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = refreshToken(requestId).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function buildHeaders(options: RequestInit, token?: string | null) {
  const headers = new Headers();

  if (options.headers) {
    const incoming = new Headers(options.headers);
    incoming.forEach((v, k) => headers.set(k, v));
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (!headers.has("Content-Type") && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  if (token) headers.set("Authorization", `Bearer ${token}`);
  else headers.delete("Authorization");

  return headers;
}

export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const requestId = uid();
  const url = `${API_BASE_URL}${path}`;

  const token = useAuthStore.getState().accessToken;
  const headers = buildHeaders(options, token);

  if (API_DEBUG) {
    console.log(`[apiFetch:${requestId}] ->`, {
      method: options.method || "GET",
      url,
      hasToken: !!token,
      hasAuthHeader: !!headers.get("Authorization"),
      contentType: headers.get("Content-Type"),
    });
  }

  let res = await fetch(url, {
    ...options,
    credentials: "include",
    headers,
  });

  if (API_DEBUG) {
    console.log(`[apiFetch:${requestId}] <-`, { status: res.status, ok: res.ok, url: res.url });
    if (!res.ok) {
      const err = await readErrorPayload(res);
      console.warn(`[apiFetch:${requestId}] non-ok payload`, err);
    }
  }

  if (res.status === 401) {
    const ok = await refreshTokenOnce(requestId);
    if (!ok) return res;

    const newToken = useAuthStore.getState().accessToken;
    const retryHeaders = buildHeaders(options, newToken);

    if (API_DEBUG) {
      console.log(`[apiFetch:${requestId}] retry ->`, {
        method: options.method || "GET",
        url,
        hasToken: !!newToken,
        hasAuthHeader: !!retryHeaders.get("Authorization"),
      });
    }

    res = await fetch(url, {
      ...options,
      credentials: "include",
      headers: retryHeaders,
    });

    if (API_DEBUG) {
      console.log(`[apiFetch:${requestId}] retry <-`, { status: res.status, ok: res.ok });
      if (!res.ok) {
        const err = await readErrorPayload(res);
        console.warn(`[apiFetch:${requestId}] retry non-ok payload`, err);
      }
    }
  }

  return res;
}
