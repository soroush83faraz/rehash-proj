"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  KeyRound,
  LogOut,
  Trash2,
  SunMedium,
  Moon,
  ChevronLeft,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import ConfirmDialog from "@/components/ui/feedback/ConfirmDialog";

export default function SettingsPage() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isDark = resolvedTheme === "dark";

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* clear locally anyway */
    }
    clearAuth();
    router.push("/welcome");
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await apiFetch("/user", { method: "DELETE" });
      if (!res.ok) throw new Error("delete failed");
      clearAuth();
      router.push("/welcome");
    } catch {
      showRehashToast({ type: "error", message: "حذف حساب انجام نشد." });
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-dvh bg-canvas pb-28 md:pb-10 md:pr-60">
      {/* compact hero */}
      <header className="px-5 pb-6 pt-6" style={{ background: "var(--grad-twilight)" }}>
        <div className="mx-auto max-w-2xl">
          <h1 className="font-display text-title font-extrabold text-white">تنظیمات</h1>
          <p className="mt-1 text-caption text-white/60">حساب و ترجیحات برنامه</p>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {/* preferences */}
        <section className="overflow-hidden rounded-[var(--radius-xl)] bg-surface shadow-elev-1">
          <Row
            icon={isDark ? <SunMedium className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            label={isDark ? "حالت روشن" : "حالت تاریک"}
            desc="تغییر پوسته‌ی برنامه"
            onClick={() => setTheme(isDark ? "light" : "dark")}
          />
          <Divider />
          <Row
            icon={<KeyRound className="h-5 w-5" />}
            label="تغییر رمز عبور"
            desc="با کد یک‌بارمصرف"
            onClick={() => router.push("/profile/changepassword")}
          />
        </section>

        {/* account (danger) */}
        <section className="overflow-hidden rounded-[var(--radius-xl)] bg-surface shadow-elev-1">
          <Row
            icon={<LogOut className="h-5 w-5" />}
            label="خروج از حساب"
            tone="danger"
            onClick={handleLogout}
          />
          <Divider />
          <Row
            icon={<Trash2 className="h-5 w-5" />}
            label="حذف حساب کاربری"
            desc="غیرفعال‌سازی دائمی حساب"
            tone="danger"
            onClick={() => setDeleteOpen(true)}
          />
        </section>
      </div>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        isLoading={deleting}
        title="حذف حساب کاربری"
        description="حساب شما غیرفعال می‌شود و از برنامه خارج می‌شوید. این کار قابل بازگشت نیست."
        confirmLabel="حذف حساب"
      />
    </div>
  );
}

function Divider() {
  return <div className="h-px bg-line" />;
}

function Row({
  icon,
  label,
  desc,
  tone = "default",
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  desc?: string;
  tone?: "default" | "danger";
  onClick: () => void;
}) {
  const danger = tone === "danger";
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-4 text-right transition-colors hover:bg-content/5"
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${
          danger ? "bg-danger/10 text-danger" : "bg-haze text-content"
        }`}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`text-subhead font-semibold ${danger ? "text-danger" : "text-content"}`}>
          {label}
        </span>
        {desc && <span className="text-micro text-content-muted">{desc}</span>}
      </span>
      <ChevronLeft className="h-5 w-5 shrink-0 text-content-muted" />
    </button>
  );
}
