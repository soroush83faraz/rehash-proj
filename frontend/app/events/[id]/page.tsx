// app/events/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import EventDetailsCard from "@/components/ui/cards/EventDetailsCard";
import { fetchEventById, type EventDetailsApi } from "@/lib/api/events";

export default function EventDetailsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;

  // In case Next gives you `string | string[]`
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const [event, setEvent] = useState<EventDetailsApi | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setError("شناسه رویداد نامعتبر است.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        const data = await fetchEventById(id);
        if (!cancelled) {
          setEvent(data);
          setError(null);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError("مشکلی در دریافت اطلاعات این فعالیت پیش آمد.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Loading state
  if (loading && !event && !error) {
    return (
      <div className="mx-auto max-w-md p-4">
        <p className="text-center text-sm text-gray-500">در حال بارگذاری...</p>
      </div>
    );
  }

  // Error / invalid / not found
  if (error || !event || !id) {
    return (
      <EventDetailsCard
        id={id ?? ""}
        name=""
        description=""
        activityType=""
        startDateTime=""
        capacity={0}
        membersCount={0}
        locationName=""
        members={[]}
        initialIsMember={false}
        errorMessage={error ?? "فعالیت پیدا نشد."}
      />
    );
  }

  // Map backend → EventDetailsCard props (inline)
  const mapped = {
    id: event.id,
    name: event.name,
    description: event.description,
    activityType: event.activity,
    startDateTime: new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(event.startTime)),
    capacity: event.maxParticipants,
    membersCount: event.participantCount,
    locationName: event.location
      ? `(${event.location.latitude.toFixed(
          4
        )}, ${event.location.longitude.toFixed(4)})`
      : "مکان روی نقشه",
    latitude: event.location?.latitude,
    longitude: event.location?.longitude,
    members: event.members.map((m) => {
      const fullName = `${m.user.profile.firstName ?? ""} ${
        m.user.profile.lastName ?? ""
      }`.trim();

      return {
        id: m.user.id,
        name: fullName || "کاربر بدون نام",
        avatarUrl: m.user.profile.avatarUrl ?? undefined,
      };
    }),
    initialIsMember: event.isMember,
  };

  return <EventDetailsCard {...mapped} />;
}
