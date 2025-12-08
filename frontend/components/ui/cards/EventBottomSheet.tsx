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

  location?: string; // فقط برای نمایش یا ساب‌کتگوری در صورت نیاز
  startTime?: string;

  capacity?: number;
  participantsCount?: number;

  // اگر از مپ دسته‌بندی داری:
  category?: ActivityCategory;
  subcategory?: string;

  lat?: number;
  lng?: number;

  initialIsJoined?: boolean;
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
}: EventBottomSheetProps) {
  const activity: Activity = {
    id,
    name: title,
    category: category ?? "fun",
    subcategory: subcategory ?? (location ?? ""),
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
