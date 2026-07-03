"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { apiFetch } from "@/lib/api";
import EmptyState from "@/components/ui/feedback/EmptyState";
import ProfileSection from "./ProfileSection";
import ProfileEventCard from "./ProfileEventCard";
import type { HostEventItem, HostEventsData } from "@/lib/profileTypes";

/**
 * "What they host" — a host's upcoming (joinable) and past events.
 * Self-fetching and fail-safe: if the endpoint isn't live yet, renders nothing.
 * `base` is "/profile/me" or "/profile/<memberId>".
 */
export default function HostEvents({ base }: { base: string }) {
  const [data, setData] = useState<HostEventsData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`${base}/events`);
        if (!res.ok) {
          if (!cancelled) setFailed(true);
          return;
        }
        const json = await res.json();
        if (!cancelled) {
          setData({
            upcoming: Array.isArray(json?.upcoming) ? json.upcoming : [],
            past: Array.isArray(json?.past) ? json.past : [],
          });
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [base]);

  if (failed) return null;

  if (data == null) {
    return (
      <ProfileSection title="رویدادها">
        <div className="h-20 animate-pulse rounded-[var(--radius-lg)] bg-surface shadow-elev-1" />
      </ProfileSection>
    );
  }

  const empty = data.upcoming.length === 0 && data.past.length === 0;

  return (
    <ProfileSection title="رویدادها">
      {empty ? (
        <EmptyState
          icon={<CalendarDays className="h-7 w-7" />}
          title="هنوز رویدادی برگزار نکرده"
        />
      ) : (
        <div className="space-y-4">
          {data.upcoming.length > 0 && (
            <Group label="آینده" items={data.upcoming} upcoming />
          )}
          {data.past.length > 0 && <Group label="گذشته" items={data.past} />}
        </div>
      )}
    </ProfileSection>
  );
}

function Group({
  label,
  items,
  upcoming = false,
}: {
  label: string;
  items: HostEventItem[];
  upcoming?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 px-1 text-label font-semibold text-content-muted">{label}</div>
      <div className="space-y-2.5">
        {items.map((e) => (
          <ProfileEventCard key={e.id} event={e} upcoming={upcoming} />
        ))}
      </div>
    </div>
  );
}
