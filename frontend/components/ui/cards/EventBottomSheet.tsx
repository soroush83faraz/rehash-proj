// src/components/ui/cards/EventBottomSheet.tsx
"use client";

import RehashBottomSheet from "../drawer/RehashBottomSheet";
import RehashEventCard from "@/components/ui/cards/RehashEventCard";

import type { Event, ActivityCategory } from "@/types/event";

type EventBottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;

  id: string;
  title: string;

  location?: string;
  startTime?: string;

  capacity?: number;
  participantsCount?: number;

  category?: ActivityCategory;
  subcategory?: string;

  lat?: number;
  lng?: number;

  initialIsJoined?: boolean;
  activityName?: string;
  isHost?: boolean;
};

export default function EventBottomSheet({
  isOpen,
  onClose,
  id,
  title,
  location,
  startTime,
  capacity,
  participantsCount,
  category,
  subcategory,
  lat,
  lng,
  initialIsJoined = false,
  activityName,
  isHost = false,
}: EventBottomSheetProps) {
  const normalizedCategory: ActivityCategory =
    (category?.toUpperCase?.() as ActivityCategory) ?? "FUN";

  // ✅ Event.location is REQUIRED in your type, so always provide it
  const safeLat = typeof lat === "number" ? lat : 0;
  const safeLng = typeof lng === "number" ? lng : 0;

  const event: Event = {
    id,
    name: title,
    startTime: startTime ?? "",

    maxParticipants: capacity ?? 0,
    participantCount: participantsCount ?? 0,

    category: normalizedCategory,
    isMember: Boolean(initialIsJoined),
    isHost: Boolean(isHost),

    activity: activityName
      ? {
          id: "unknown",
          name: activityName,
          type: normalizedCategory,
        }
      : undefined,

    location: { lat: safeLat, long: safeLng },

    // if your Event type has this field, keep it (otherwise delete it)
    // subcategory: subcategory ?? location ?? "",
  };

  return (
    
    <RehashBottomSheet isOpen={isOpen} onClose={onClose}>
      <RehashEventCard activity={event} />
    </RehashBottomSheet>
  );
}
