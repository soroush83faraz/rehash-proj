// app/components/EventDetailsWrapper.tsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import EventDetailsCard, {
  type EventDetailsCardProps,
  type Member,
} from "./EventDetailsCard";

type EventDetailsWrapperProps = {
  eventId: string;
  onClose?: () => void;
};

// اسکیمای تقریبی رویداد کامل از بک‌اند (هر چی اضافه بود، مشکلی نیست)
type EventFromApiFull = {
  id: string;
  name: string;
  description?: string | null;
  startTime?: string;
  startDateTime?: string; // اگر بک‌اند این‌طوری بود
  maxParticipants?: number;
  participantCount?: number;
  location?: {
    name?: string;
    lat?: number;
    long?: number;
  };
  activity?: string; // activityId یا نوع فعالیت
  members?: Member[];
  isMember?: boolean;
  is_host?: boolean;
};

export default function EventDetailsWrapper({
  eventId,
  onClose,
}: EventDetailsWrapperProps) {
  const [cardProps, setCardProps] = useState<EventDetailsCardProps | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;

    const fetchDetails = async () => {
      setIsLoading(true);
      setErrorMessage(undefined);

      try {
        // اگر آدرس API فرق دارد، فقط همین را عوض کن
        const response = await apiFetch(`/events/${eventId}`, {
          method: "GET",
        });

        if (!response.ok) {
          const text = await response.text().catch(() => "");
          console.error("Failed to fetch event details:", response.status, text);

          if (!cancelled) {
            const message =
              response.status === 404
                ? "ایونت مورد نظر پیدا نشد."
                : "خطا در دریافت جزئیات ایونت.";
            setErrorMessage(message);

            // حداقل یک کارت با errorMessage نشان بدهیم
            setCardProps({
              id: eventId,
              name: "ایونت",
              description: "",
              activityType: "",
              startDateTime: "",
              capacity: 0,
              membersCount: 0,
              locationName: "",
              latitude: undefined,
              longitude: undefined,
              members: [],
              initialIsMember: false,
              errorMessage: message,
              isHost: false,
              onClose,
            });
          }

          return;
        }

        const data: EventFromApiFull = await response.json();
        if (cancelled) return;

        const mapped: EventDetailsCardProps = {
          id: data.id,
          name: data.name,
          description: data.description ?? "",
          activityType: data.activity ?? "",
          startDateTime:
            data.startDateTime ??
            data.startTime ??
            new Date().toISOString(), // اگر نبود، یه مقدار پیش‌فرض
          capacity: data.maxParticipants ?? 0,
          membersCount:
            data.participantCount ?? data.members?.length ?? 0,
          locationName: data.location?.name ?? "",
          latitude: data.location?.lat,
          longitude: data.location?.long,
          members: data.members ?? [],
          initialIsMember: data.isMember ?? false,
          errorMessage: undefined,
          isHost: data.is_host ?? false,
          onClose,
        };

        setCardProps(mapped);
      } catch (err) {
        console.error("Error fetching event details:", err);
        if (!cancelled) {
          const message = "مشکلی در ارتباط با سرور پیش آمد.";
          setErrorMessage(message);

          setCardProps({
            id: eventId,
            name: "ایونت",
            description: "",
            activityType: "",
            startDateTime: "",
            capacity: 0,
            membersCount: 0,
            locationName: "",
            latitude: undefined,
            longitude: undefined,
            members: [],
            initialIsMember: false,
            errorMessage: message,
            isHost: false,
            onClose,
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    if (eventId) {
      fetchDetails();
    }

    return () => {
      cancelled = true;
    };
  }, [eventId, onClose]);

  // اسپیتر/لودینگ ساده بالا یا کنار کارت
  if (isLoading && !cardProps) {
    return (
      <div
        dir="rtl"
        style={{
          padding: 16,
          fontSize: 13,
          textAlign: "center",
        }}
      >
        در حال دریافت جزئیات ایونت...
      </div>
    );
  }

  if (!cardProps) {
    return (
      <div
        dir="rtl"
        style={{
          padding: 16,
          fontSize: 13,
          textAlign: "center",
          color: "#dc2626",
        }}
      >
        {errorMessage ?? "اطلاعاتی برای این ایونت پیدا نشد."}
      </div>
    );
  }

  return (
    <div dir="rtl">
      {/* اگر دوست داشتی، این لودینگ رو هم به شکل نوار بالای کارت نشون بده */}
      {isLoading && (
        <div
          style={{
            fontSize: 12,
            marginBottom: 8,
            color: "#6b7280",
            textAlign: "right",
          }}
        >
          در حال به‌روزرسانی اطلاعات...
        </div>
      )}

      <EventDetailsCard {...cardProps} />
    </div>
  );
}
