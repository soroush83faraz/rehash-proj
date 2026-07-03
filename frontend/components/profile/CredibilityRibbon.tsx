"use client";

import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { faNum, jalaliYear } from "@/lib/date";
import type { HostSummary } from "@/lib/profileTypes";

/**
 * The one-line trust statement on the twilight hero (white/gold text):
 * rating · events held · member-since. Reads honestly when data is missing.
 */
export default function CredibilityRibbon({ summary }: { summary: HostSummary | null }) {
  if (!summary) return null;

  const items: ReactNode[] = [];

  items.push(
    summary.rating ? (
      <span className="inline-flex items-center gap-1 font-semibold text-white">
        <Star className="h-4 w-4 fill-accent text-accent" />
        {faNum(summary.rating.average)}
        <span className="font-normal text-white/55">({faNum(summary.rating.count)})</span>
      </span>
    ) : (
      <span className="text-white/55">هنوز امتیازی ندارد</span>
    )
  );

  if (summary.eventsHosted > 0) {
    items.push(<span className="text-white/85">{faNum(summary.eventsHosted)} رویداد</span>);
  }

  if (summary.memberSince) {
    items.push(
      <span className="text-white/55">عضو از {jalaliYear(summary.memberSince)}</span>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-caption">
      {items.map((node, i) => (
        <span key={i} className="inline-flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden className="text-white/25">
              ·
            </span>
          )}
          {node}
        </span>
      ))}
    </div>
  );
}
