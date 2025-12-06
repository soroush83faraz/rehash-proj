"use client";

import { useEffect, useState } from "react";
import RehashButton from "@/components/ui/buttons/RehashButton";
import EventBottomSheet from "@/components/ui/cards/EventBottomSheet";
import { fetchEventById, type EventDetailsApi } from "@/lib/api/events";

// 👇 یک شناسه واقعی از دیتابیس اینجا بگذار
const TEST_EVENT_ID = "3ac2e987-6993-4616-bc02-8e70d1102c22";

export default function TestEventsPage() {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [summary, setSummary] = useState<{
    id: string;
    title: string;
    location?: string;
    startTime?: string;
    capacity?: number;
    participantsCount?: number;
    initialIsJoined?: boolean;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const data: EventDetailsApi = await fetchEventById(TEST_EVENT_ID);

        const formattedStart = new Intl.DateTimeFormat("fa-IR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(new Date(data.startTime));

        setSummary({
          id: data.id,
          title: data.name,
          location: data.location
            ? `(${data.location.latitude.toFixed(
                4
              )}, ${data.location.longitude.toFixed(4)})`
            : "مکان روی نقشه",
          startTime: formattedStart,
          capacity: data.maxParticipants,
          participantsCount: data.participantCount,
          initialIsJoined: data.isMember,
        });
      } catch (err) {
        console.error("Error loading test event:", err);
        setErrorMessage("ارتباط با سرور برقرار نشد یا دسترسی مجاز نیست.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const toggleSheet = () => setIsSheetOpen((prev) => !prev);

  if (loading) {
    return (
      <div className="p-4 text-sm text-gray-500">
        در حال دریافت رویداد تست...
      </div>
    );
  }

  if (errorMessage || !summary) {
    return (
      <div className="p-4 text-sm text-red-600">
        {errorMessage ?? "امکان بارگذاری رویداد تست وجود ندارد."}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 space-y-4">
      <RehashButton
        text="باز کردن Bottom Sheet رویداد تست"
        onClick={toggleSheet}
      />

      <EventBottomSheet
        isOpen={isSheetOpen}
        onClose={toggleSheet}
        id={summary.id}
        title={summary.title}
        location={summary.location}
        startTime={summary.startTime}
        capacity={summary.capacity}
        participantsCount={summary.participantsCount}
        initialIsJoined={summary.initialIsJoined}
      />
    </div>
  );
}
