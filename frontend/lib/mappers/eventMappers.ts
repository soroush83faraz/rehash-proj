// lib/mappers/eventMappers.ts
import type { EventDetailsApi, EventMemberApi } from "@/lib/api/events";
import type {
  EventDetailsCardProps,
  Member,
} from "@/components/ui/cards/EventDetailsCard";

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
 * Backend may or may not send userId.
 * We'll fallback to memberId just to keep Links working,
 * but ideally backend should include userId for each member.
 */
function mapMember(m: EventMemberApi, roleOverride?: Member["role"]): Member {
  return {
    memberId: m.id, // ✅ EventMember row id (also what /remove and /allow expect, based on your payload)
    userId: m.userId ?? m.id, // ⚠️ fallback until backend provides userId
    name: memberFullName(m),
    avatarUrl: m.profile?.avatarUrl ?? undefined,
    role: roleOverride ?? (m.role as Member["role"]),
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

  // be defensive: backend might send nulls
  const lat = loc.latitude ?? undefined;
  const lng = loc.longitude ?? undefined;

  if (typeof lat === "number" && typeof lng === "number") {
    return {
      locationName: `(${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      latitude: lat,
      longitude: lng,
    };
  }

  return { locationName: "مکان روی نقشه" };
}

/**
 * ✅ Fix refresh problem:
 * Backend now sends `removedMembers` separately.
 * We treat:
 * - active members = event.members
 * - removed members = event.removedMembers
 *
 * If backend ever also embeds role=REMOVED inside `members`,
 * we still guard against duplicates.
 */
export function mapEventApiToDetailsProps(
  event: EventDetailsApi
): EventDetailsCardProps {
  const membersRaw = Array.isArray(event.members) ? event.members : [];
  const removedRaw = Array.isArray((event as any).removedMembers)
    ? ((event as any).removedMembers as EventMemberApi[])
    : [];

  const activeMembers = membersRaw
    // in case backend includes REMOVED in members (older shape)
    .filter((m) => m.role !== "REMOVED")
    .map((m) => mapMember(m));

  const removedMembers = removedRaw.map((m) => mapMember(m, "REMOVED"));

  // de-dupe: if someone appears in both lists, keep them removed
  const removedIds = new Set(removedMembers.map((m) => m.memberId));
  const activeMembersDeduped = activeMembers.filter(
    (m) => !removedIds.has(m.memberId)
  );

  const { locationName, latitude, longitude } = formatLocation(event);

  return {
    id: event.id,
    name: event.name ?? "",
    description: event.description ?? "",
    activity: event.activity ?? {id: "", name: "", type: "OTHER"},
    startDateTime: formatStartFa(event.startTime),
    capacity: Number(event.maxParticipants ?? 0),
    membersCount: Number(event.participantCount ?? activeMembersDeduped.length ?? 0),
    locationName,
    latitude,
    longitude,
    members: activeMembersDeduped,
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
