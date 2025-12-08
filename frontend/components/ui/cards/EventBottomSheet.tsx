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
  initialIsJoined?: boolean;

  /** optional – if you have the category from your events list */
  category?: ActivityCategory;
  subcategory?: string;
  lat?: number;
  lng?: number;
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
  initialIsJoined = false,
  category,
  subcategory,
  lat,
  lng,
  isHost,
}: EventBottomSheetProps) {
  // Build the Activity object expected by RehashEventCard
  const activity: Activity = {
    id,
    name: title,
    category: category ?? "fun", // default if not provided
    subcategory: subcategory ?? location ?? "",
    startTime: startTime ?? "",
    capacity: capacity ?? 0,
    memberCount: participantsCount ?? 0,
    lat,
    lng,
    isMember: initialIsJoined,
    isHost,
  };

  return (
    <RehashBottomSheet isOpen={isOpen} onClose={onClose}>
      <div className="w-full">
        <RehashEventCard activity={activity} />
      </div>
    </RehashBottomSheet>
  );
}
