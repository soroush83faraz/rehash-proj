// src/components/ui/cards/EventWrapper.tsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import type { EventDetailsApi } from "@/lib/api/events";
import { mapEventApiToBottomSheetData, type EventBottomSheetData } from "@/lib/mappers/eventMappers";

type EventWrapperProps = {
  eventId: string;
  onClose: () => void;
};

export default function EventWrapper({ eventId, onClose }: EventWrapperProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetData, setSheetData] = useState<EventBottomSheetData | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchEvent() {
      try {
        setLoading(true);
        setError(null);
        setSheetData(null);

        const res = await apiFetch(`/events/${eventId}`, { method: "GET" });

        if (!res.ok) {
          if (res.status === 404) setError("این فعالیت پیدا نشد.");
          else setError("خطا در دریافت جزئیات فعالیت.");
          return;
        }

        const e = (await res.json()) as EventDetailsApi;

        if (!cancelled) {
          setSheetData(mapEventApiToBottomSheetData(e));
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setError("خطا در ارتباط با سرور.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchEvent();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  if (error) {
    console.error(error);
    return null;
  }

  if (loading || !sheetData) return null;

  return (
    <EventBottomSheet
      isOpen={true}
      onClose={onClose}
      id={sheetData.id}
      title={sheetData.title}
      activityName={sheetData.activityName}
      location={sheetData.location}
      startTime={sheetData.startTime}
      capacity={sheetData.capacity}
      participantsCount={sheetData.participantsCount}
      initialIsJoined={sheetData.initialIsJoined}
      isHost={sheetData.isHost} // <-- make sure EventBottomSheet supports this prop
    />
  );
}
