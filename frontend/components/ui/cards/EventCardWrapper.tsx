// src/components/ui/cards/EventWrapper.tsx
"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import { AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashText from "@/components/ui/typography/RehashText";
import type { EventDetailsApi } from "@/lib/api/events";
import {
  mapEventApiToBottomSheetData,
  type BottomSheetData,
} from "@/lib/mappers/eventMappers";

type EventWrapperProps = {
  eventId: string;
  onClose: () => void;
};

export default function EventWrapper({ eventId, onClose }: EventWrapperProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetData, setSheetData] = useState<BottomSheetData | null>(null);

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
    return (
      <RehashBottomSheet isOpen onClose={onClose}>
        <div
          dir="rtl"
          className="flex flex-col items-center justify-center gap-3 py-8 text-center"
        >
          <AlertCircle className="h-8 w-8 text-danger" />
          <RehashText className="text-sm text-content-muted">{error}</RehashText>
        </div>
      </RehashBottomSheet>
    );
  }

  if (loading || !sheetData) {
    return (
      <RehashBottomSheet isOpen onClose={onClose}>
        <div
          dir="rtl"
          className="flex flex-col items-center justify-center gap-3 py-10"
        >
          <Spinner className="text-gold-500" size="lg" />
          <RehashText className="text-sm text-content-muted">
            در حال بارگذاری...
          </RehashText>
        </div>
      </RehashBottomSheet>
    );
  }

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
