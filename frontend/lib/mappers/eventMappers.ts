// lib/mappers/eventMappers.ts
import type { EventDetailsApi, EventMemberApi } from "@/lib/api/events";
import type { EventDetailsCardProps, Member } from "@/components/ui/cards/EventDetailsCard";

export type BottomSheetData = {
  id: string;
  title: string;
  activityName?: string;
  location?: string;
  startTime?: string;
  capacity?: number;
  participantsCount?: number;
  initialIsJoined?: boolean;
  isHost?: boolean;
};

function memberFullName(m: EventMemberApi): string {
  const first = m.profile?.firstName ?? "";
  const last = m.profile?.lastName ?? "";
  const full = `${first} ${last}`.trim();
  return full || "کاربر بدون نام";
}

/**
 * ✅ IMPORTANT:
 * Backend doesn't send userId, so we *cannot* link to /users/:id reliably.
 * We'll use memberId as a fallback userId just to keep Links working,
 * but ideally backend should include userId for each member.
 */
function mapMember(m: EventMemberApi): Member {
  return {
    memberId: m.id,                // ✅ EventMember row id
    userId: m.userId ?? m.id,      // ⚠️ fallback until backend provides userId
    name: memberFullName(m),
    avatarUrl: m.profile?.avatarUrl ?? undefined,
    role: m.role,
  };
}

function formatStartFa(startTime?: string | null): string {
  if (!startTime) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(startTime));
  } catch {
    return startTime;
  }
}

function formatLocation(event: EventDetailsApi): {
  locationName: string;
  latitude?: number;
  longitude?: number;
} {
  const loc = event.location;
  if (!loc) return { locationName: "مکان روی نقشه" };
  return {
    locationName: `(${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)})`,
    latitude: loc.latitude,
    longitude: loc.longitude,
  };
}

export function mapEventApiToDetailsProps(event: EventDetailsApi): EventDetailsCardProps {
  const membersRaw = event.members ?? [];

  const activeMembers = membersRaw
    .filter((m) => m.role !== "REMOVED")
    .map(mapMember);

  const removedMembers = membersRaw
    .filter((m) => m.role === "REMOVED")
    .map(mapMember);

  const { locationName, latitude, longitude } = formatLocation(event);

  return {
    id: event.id,
    name: event.name ?? "",
    description: event.description ?? "",
    activityType: event.activity?.name ?? "",
    startDateTime: formatStartFa(event.startTime),
    capacity: Number(event.maxParticipants ?? 0),
    membersCount: Number(event.participantCount ?? activeMembers.length ?? 0),
    locationName,
    latitude,
    longitude,
    members: activeMembers,
    removedMembers,
    initialIsMember: Boolean(event.isMember),
    isHost: Boolean(event.isHost),
  };
}

export function mapEventApiToBottomSheetData(event: EventDetailsApi): BottomSheetData {
  const { locationName } = formatLocation(event);

  return {
    id: event.id,
    title: event.name ?? "",
    activityName: event.activity?.name ?? undefined,
    location: locationName,
    startTime: formatStartFa(event.startTime),
    capacity: Number(event.maxParticipants ?? 0),
    participantsCount: Number(event.participantCount ?? 0),
    initialIsJoined: Boolean(event.isMember),
    isHost: Boolean(event.isHost),
  };
}
