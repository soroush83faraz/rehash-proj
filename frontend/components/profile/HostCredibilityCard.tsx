"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "@heroui/react";
import { ChevronLeft, Crown } from "lucide-react";
import { apiFetch } from "@/lib/api";
import StarRating from "@/components/ui/feedback/StarRating";
import { faNum, jalaliYear } from "@/lib/date";
import type { HostSummary } from "@/lib/profileTypes";

/**
 * "Hosted by" card for the event-details page — surfaces the host's credibility
 * (received rating + events held) so a viewer can judge before joining. Links to
 * the host's profile (by EventMember id). Fail-safe: degrades to a plain
 * host + "view profile" card if the summary endpoint isn't live yet.
 */
export default function HostCredibilityCard({
  memberId,
  name,
  avatarUrl,
}: {
  memberId: string;
  name: string;
  avatarUrl?: string;
}) {
  const [summary, setSummary] = useState<HostSummary | null>(null);

  useEffect(() => {
    if (!memberId) return;
    let alive = true;
    (async () => {
      try {
        const res = await apiFetch(`/profile/${memberId}/summary`);
        if (!res.ok) return;
        const data = await res.json();
        if (alive) setSummary(data as HostSummary);
      } catch {
        /* credibility is optional — card still shows host + link */
      }
    })();
    return () => {
      alive = false;
    };
  }, [memberId]);

  const meta: string[] = [];
  if (summary?.eventsCompleted) meta.push(`${faNum(summary.eventsCompleted)} رویداد برگزارشده`);
  else if (summary?.eventsHosted) meta.push(`${faNum(summary.eventsHosted)} رویداد`);
  if (summary?.memberSince) meta.push(`عضو از ${jalaliYear(summary.memberSince)}`);

  return (
    <Link
      href={`/profile/${memberId}`}
      className="flex items-center gap-3 rounded-[var(--radius-lg)] py-1 transition-opacity active:opacity-80"
    >
      <Avatar
        src={avatarUrl}
        name={name}
        className="h-16 w-16 shrink-0 text-large ring-2 ring-accent/40"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Crown className="h-3.5 w-3.5 text-accent" />
          <span className="text-micro font-semibold text-content-muted">میزبان</span>
        </div>
        <div className="truncate text-subhead font-bold text-content">{name}</div>

        {summary?.rating ? (
          <StarRating
            value={summary.rating.average}
            count={summary.rating.count}
            size="sm"
            showValue
            className="mt-1"
          />
        ) : null}

        {meta.length > 0 ? (
          <div className="mt-0.5 text-caption text-content-muted">{meta.join(" · ")}</div>
        ) : !summary?.rating ? (
          <div className="mt-0.5 text-caption text-content-muted">مشاهده پروفایل</div>
        ) : null}
      </div>

      <ChevronLeft className="h-5 w-5 shrink-0 text-content-muted" />
    </Link>
  );
}
