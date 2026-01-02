"use client";

import { useAuthStore } from "@/store/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3004";

async function refreshToken() {
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) {
    useAuthStore.getState().clearAuth();
    return false;
  }

  const data = await res.json();
  useAuthStore.getState().setAuth(
    data.accessToken,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useAuthStore.getState().user as any
  );

  return true;
}

export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = useAuthStore.getState().accessToken;

  // ✅ هدرها را بساز؛ Authorization فقط وقتی token داریم
  const headers = new Headers(options.headers);

  // اگر body فرم‌دیتا نیست، Content-Type را بگذار
  // (اگر بعداً فایل آپلود کردی، این جلوی خراب شدن multipart را می‌گیرد)
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else {
    headers.delete("Authorization"); // ✅ مطمئن شو اصلاً نرفته
  }

  // 1) درخواست اصلی
  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  // 2) اگر 401 شد، یک بار refresh و retry
  if (res.status === 401) {
    const ok = await refreshToken();
    if (!ok) return res;

    const newToken = useAuthStore.getState().accessToken;

    const retryHeaders = new Headers(options.headers);
    if (!retryHeaders.has("Content-Type") && !(options.body instanceof FormData)) {
      retryHeaders.set("Content-Type", "application/json");
    }
    if (newToken) retryHeaders.set("Authorization", `Bearer ${newToken}`);
    else retryHeaders.delete("Authorization");

    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: retryHeaders,
    });
  }

  return res;
}
