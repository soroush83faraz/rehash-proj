"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityId } from "@/data/activities";
import { formatJalaliDayMonth, relativeFa, faNum } from "@/lib/date";
import type { HostEventItem } from "@/lib/profileTypes";

/**
 * A compact event row for a host's profile — activity image/icon + name +
 * date + capacity chip. Links to the event detail page. Purely presentational
 * (no join/leave logic); read-only surfacing of what a host runs.
 */
export default function ProfileEventCard({
  event,
  upcoming = false,
}: {
  event: HostEventItem;
  upcoming?: boolean;
}) {
  const img = event.activity?.showcaseImageUrl || null;
  const slug = (event.activity?.id ?? "") as ActivityId;

  return (
    <Link
      href={`/events/${event.id}`}
      className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-surface p-3 shadow-elev-1 transition-transform active:scale-[0.99]"
    >
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-brand ring-1 ring-line">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <ActivityIcon type={slug} className="h-6 w-6 text-accent" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-subhead font-semibold text-content">{event.name}</p>
        <p className="mt-0.5 truncate text-caption text-content-muted">
          {event.activity?.name ?? "رویداد"}
          {event.startTime && (
            <>
              {" · "}
              {upcoming ? relativeFa(event.startTime) : formatJalaliDayMonth(event.startTime)}
            </>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-full bg-haze px-2.5 py-1 text-caption font-semibold text-content-muted">
        <Users className="h-3.5 w-3.5" />
        {faNum(event.participantCount)}
        <span className="text-content-muted/60">/{faNum(event.maxParticipants)}</span>
      </div>
    </Link>
  );
}
