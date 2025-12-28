"use client";

import { useAuthStore } from "@/store/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3004";

async function refreshToken() {
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include", // برای refreshToken تو کوکی
  });

  if (!res.ok) {
    // refresh شکست خورد → لاگ‌اوت محلی
    useAuthStore.getState().clearAuth();
    return false;
  }

  const data = await res.json();
  useAuthStore
    .getState()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .setAuth(data.accessToken, useAuthStore.getState().user as any);

  return true;
}

/**
 * apiFetch: همیشه این رو به‌جای fetch استفاده کن
 * - اتومات accessToken رو تو header می‌ذاره
 * - اگر 401 بود خودش /auth/refresh رو صدا می‌زنه و یه بار دیگه request رو تکرار می‌کنه
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = useAuthStore.getState().accessToken;
  console.log("api sent token", token)
  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include", // برای کوکی‌ها
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  // اگر accessToken منقضی شده
  if (res.status === 401) {
    const ok = await refreshToken();
    if (!ok) {
      return res; // لاگین کاربر پرید
    }

    const newToken = useAuthStore.getState().accessToken;

    // درخواست اصلی رو دوباره بزن
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        Authorization: newToken ? `Bearer ${newToken}` : "",
      },
    });
  }

  return res;
}
