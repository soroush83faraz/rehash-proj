"use client";

import Link from "next/link";
import { Sparkles, ChevronLeft } from "lucide-react";

type Row = { label: string; href?: string; onClick?: () => void };

/**
 * A subtle own-profile nudge to fill in trust-building basics. Renders nothing
 * once everything's done. Not a big ring — just the missing steps.
 */
export default function CompletenessNudge({
  hasAvatar,
  favoritesCount,
  eventsHosted,
  onAddAvatar,
}: {
  hasAvatar: boolean;
  favoritesCount: number;
  eventsHosted: number;
  onAddAvatar?: () => void;
}) {
  const rows: Row[] = [];
  if (!hasAvatar) rows.push({ label: "افزودن عکس پروفایل", onClick: onAddAvatar });
  if (favoritesCount === 0)
    rows.push({ label: "انتخاب فعالیت‌های مورد علاقه", href: "/profile/activity" });
  if (eventsHosted === 0) rows.push({ label: "برگزاری اولین رویداد", href: "/AddEvent" });

  if (rows.length === 0) return null;

  const rowClass =
    "flex w-full items-center justify-between gap-2 rounded-[var(--radius-md)] bg-surface px-3 py-2.5 text-right text-label font-medium text-content shadow-elev-1";

  return (
    <div className="rounded-[var(--radius-xl)] border border-accent/30 bg-accent/5 p-4">
      <div className="mb-1.5 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-accent" />
        <span className="text-subhead font-bold text-content">پروفایلت رو کامل‌تر کن</span>
      </div>
      <p className="mb-3 text-caption text-content-muted">
        پروفایل کامل، اعتماد بقیه رو بیشتر می‌کند.
      </p>
      <div className="space-y-2">
        {rows.map((r) =>
          r.href ? (
            <Link key={r.label} href={r.href} className={rowClass}>
              <span>{r.label}</span>
              <ChevronLeft className="h-4 w-4 text-content-muted" />
            </Link>
          ) : (
            <button key={r.label} type="button" onClick={r.onClick} className={rowClass}>
              <span>{r.label}</span>
              <ChevronLeft className="h-4 w-4 text-content-muted" />
            </button>
          )
        )}
      </div>
    </div>
  );
}
