// src/lib/mappers/eventMappers.ts
import type { EventDetailsApi } from "@/lib/api/events";
import type { EventDetailsCardProps } from "@/components/ui/cards/EventDetailsCard";

export function mapEventApiToDetailsProps(
  event: EventDetailsApi,
): EventDetailsCardProps {
  const members = event.members.map((m) => {
    const fullName = `${m.user.profile.firstName ?? ""} ${
      m.user.profile.lastName ?? ""
    }`.trim();

    return {
      id: m.user.id,
      name: fullName || "کاربر بدون نام",
      avatarUrl: m.user.profile.avatarUrl ?? undefined,
    };
  });

  const locationName = event.location
    ? `(${event.location.latitude.toFixed(4)}, ${event.location.longitude.toFixed(
        4,
      )})`
    : "مکان روی نقشه";

  const formattedStart = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(event.startTime));

  return {
    id: event.id,
    name: event.name,
    description: event.description,
    activityType: event.activity, // later you can map "football" => "فوتبال"
    startDateTime: formattedStart,
    capacity: event.maxParticipants,
    membersCount: event.participantCount,
    locationName,
    latitude: event.location?.latitude,
    longitude: event.location?.longitude,
    members,
    initialIsMember: event.isMember,
    // errorMessage is optional, we leave it undefined here
  };
}
