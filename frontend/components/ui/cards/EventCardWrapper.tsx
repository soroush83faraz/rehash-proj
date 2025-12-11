// src/components/ui/cards/EventWrapper.tsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import type { EventDetailsApi } from "@/lib/api/events";

type EventWrapperProps = {
  eventId: string;
  onClose: () => void;
};

type SheetData = {
  id: string;
  title: string;
  activityName?: string;
  location?: string;
  startTime?: string;
  capacity?: number;
  participantsCount?: number;
  initialIsJoined?: boolean;
};

export default function EventWrapper({ eventId, onClose }: EventWrapperProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetData, setSheetData] = useState<SheetData | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchEvent() {
      try {
        setLoading(true);
        setError(null);
        setSheetData(null);

        const res = await apiFetch(`/events/${eventId}`, { method: "GET" });

        if (!res.ok) {
          if (res.status === 404) {
            setError("این فعالیت پیدا نشد.");
          } else {
            setError("خطا در دریافت جزئیات فعالیت.");
          }
          return;
        }

        const e = (await res.json()) as EventDetailsApi;

        // map backend → bottom sheet props
        const formattedStart = e.startTime
          ? new Intl.DateTimeFormat("fa-IR", {
              dateStyle: "full",
              timeStyle: "short",
            }).format(new Date(e.startTime))
          : undefined;

        const locationLabel = e.location
          ? `(${e.location.latitude.toFixed(4)}, ${e.location.longitude.toFixed(
              4
            )})`
          : undefined;

        if (!cancelled) {
          setSheetData({
            id: e.id,
            title: e.name,
            // activityName: e.activity?.name ?? "",  uncomment when endpoint's ready
            location: locationLabel,
            startTime: formattedStart,
            capacity: e.maxParticipants,
            participantsCount: e.participantCount,
            initialIsJoined: e.isMember,
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setError("خطا در ارتباط با سرور.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchEvent();

    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const handleClose = () => {
    onClose();
  };

  // اگر خطا رخ داد، می‌تونی تصمیم بگیری شییت رو نبینی
  if (error) {
    console.error(error);
    return null;
  }

  // تا وقتی دیتا لود نشده، شییت رو نشون نمی‌دیم
  if (loading || !sheetData) {
    return null;
  }

  // همه‌چی اوکِی → شییت رو با پراپ‌های درست نشون بده
  return (
    <EventBottomSheet
      isOpen={true} // خود وجود EventWrapper یعنی "باز" بودن شییت
      onClose={handleClose}
      id={sheetData.id}
      title={sheetData.title}
      activityName={sheetData.activityName}
      location={sheetData.location}
      startTime={sheetData.startTime}
      capacity={sheetData.capacity}
      participantsCount={sheetData.participantsCount}
      initialIsJoined={sheetData.initialIsJoined}
    />
  );
}
