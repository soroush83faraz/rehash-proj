// src/lib/avatarUploader.ts
import { apiFetch } from "@/lib/api";

export type UploadAvatarResponse =
  | { message?: string; profile?: { avatarUrl?: string } }
  | { message?: string; avatarUrl?: string }
  | Record<string, any>;

export type UploadAvatarOptions = {
  /**
   * Backend endpoint. Default: /profile/avatar
   */
  endpoint?: string;
  /**
   * Multipart field name. Your backend expects: avatar
   */
  fieldName?: string;
  /**
   * Allowed MIME types
   */
  allowedTypes?: string[];
  /**
   * Max file size in bytes (default 5MB)
   */
  maxBytes?: number;
  /**
   * Called after successful upload (e.g. refetch profile)
   */
  afterUpload?: () => Promise<void> | void;
};

export function validateAvatarFile(
  file: File,
  opts?: Pick<UploadAvatarOptions, "allowedTypes" | "maxBytes">
) {
  const allowedTypes = opts?.allowedTypes ?? [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];
  const maxBytes = opts?.maxBytes ?? 5 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    throw new Error("فرمت تصویر باید jpeg، png یا webp باشد.");
  }
  if (file.size > maxBytes) {
    throw new Error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
  }
}

function extractAvatarUrl(json: UploadAvatarResponse | null): string | null {
  if (!json || typeof json !== "object") return null;

  // Most common shapes:
  // { profile: { avatarUrl } }
  const p = (json as any).profile?.avatarUrl;
  if (typeof p === "string" && p.trim()) return p;

  // { avatarUrl }
  const a = (json as any).avatarUrl;
  if (typeof a === "string" && a.trim()) return a;

  // just in case: { data: { avatarUrl } }
  const d = (json as any).data?.avatarUrl;
  if (typeof d === "string" && d.trim()) return d;

  return null;
}

async function safeReadJson(res: Response) {
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  try {
    return (await res.clone().json()) as UploadAvatarResponse;
  } catch {
    return null;
  }
}

function errorMessageFromPayload(payload: any): string {
  if (!payload) return "خطا در آپلود تصویر";
  if (typeof payload === "string") return payload;
  if (typeof payload?.message === "string") return payload.message;
  if (typeof payload?.error === "string") return payload.error;
  if (typeof payload?.code === "string") return payload.code;
  return "خطا در آپلود تصویر";
}

/**
 * Upload avatar file to backend.
 * - Uses multipart/form-data with field name "avatar" (default).
 * - Does NOT fail if response doesn't include avatarUrl (we can refetch instead).
 */
export async function uploadProfileAvatar(file: File, options?: UploadAvatarOptions) {
  validateAvatarFile(file, options);

  const endpoint = options?.endpoint ?? "/profile/avatar";
  const fieldName = options?.fieldName ?? "avatar";

  const form = new FormData();
  form.append(fieldName, file);

  const res = await apiFetch(endpoint, { method: "POST", body: form });

  const json = await safeReadJson(res);
  if (!res.ok) {
    throw new Error(errorMessageFromPayload(json));
  }

  // Some backends return avatarUrl, some don't. Both are fine.
  const avatarUrl = extractAvatarUrl(json);

  // Always allow caller to refetch profile (source of truth).
  await options?.afterUpload?.();

  return {
    ok: true as const,
    avatarUrl,
    raw: json,
  };
}
