// src/components/ui/cards/EventBottomSheet.tsx
"use client";

import RehashBottomSheet from "../drawer/RehashBottomSheet";
import RehashEventCard, {
  type Activity,
  type ActivityCategory,
} from "@/components/ui/cards/RehashEventCard";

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

  // 🔹 NEW: activity.name from backend
  activityName?: string;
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
}: EventBottomSheetProps) {
  const activity: Activity = {
    id,
    name: title,
    activityName, // can be undefined, that's fine (optional)
    category: category ?? "fun",
    subcategory: subcategory ?? location ?? "",
    startTime: startTime ?? "",
    capacity: capacity ?? 0,
    memberCount: participantsCount ?? 0,
    lat,
    lng,
    isMember: initialIsJoined,
  };

  return (
    <RehashBottomSheet isOpen={isOpen} onClose={onClose}>
      <RehashEventCard activity={activity} />
    </RehashBottomSheet>
  );
}
