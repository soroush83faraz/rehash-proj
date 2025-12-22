"use client";

import ActivityCard from "@/components/ui/cards/RehashEventCard";
import { apiFetch } from "@/lib/api";
import type { Event } from "@/types/event";
import {
  mapApiItemToEvent,
  type SearchEventsRequest,
  type SearchEventsResponseItem,
} from "@/types/nearby-events";
import React, { useEffect, useState } from "react";

const DEFAULT_LOCATION = { lat: 35.7195, long: 51.4078, dist: 180 };
const DEFAULT_LIMIT = 50;

export default function MyActivitiesPage() {
  const [activities, setActivities] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchMyActivities = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const body: SearchEventsRequest = {
          location: DEFAULT_LOCATION,
          filter: { is_member: true, excludePast: true },
          pagination: { cursor: 0, limit: DEFAULT_LIMIT },
          fields: [
            "id",
            "name",
            "description",
            "startTime",
            "participantCount",
            "maxParticipants",
            "activity",
            "location",
            "isMember",
            "isHost",
            "icon",
          ],
        };

        const res = await apiFetch("/events/search", {
          method: "POST",
          body: JSON.stringify(body),
        });

        const text = await res.text();
        if (!res.ok) {
          console.error("My activities fetch failed:", res.status, text);
          if (!cancelled) setError("Failed to load activities.");
          return;
        }

        const data: SearchEventsResponseItem[] = JSON.parse(text);
        const mapped = (data ?? [])
          .map(mapApiItemToEvent)
          .map((event) => ({ ...event, showActionButton: false }));

        if (!cancelled) setActivities(mapped);
      } catch (err) {
        console.error("My activities fetch threw:", err);
        if (!cancelled) setError("Failed to load activities.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchMyActivities();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F9FAF9] font-vazirmatn">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-4">
        <h1 className="text-lg font-bold text-[#071D1D] text-center">
لیست فعالیت های من</h1>
      </div>

      {/* List */}
      <div className="px-3 pt-4 pb-24 space-y-3">
        {isLoading && (
          <p className="text-center text-sm text-gray-500">Loading...</p>
        )}

        {error && (
          <p className="text-center text-sm text-red-500">{error}</p>
        )}

        {!isLoading && !error && activities.length === 0 && (
          <p className="text-center text-sm text-gray-500">
            No activities yet.
          </p>
        )}

        {activities.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} />
        ))}
      </div>
    </div>
  );
}
