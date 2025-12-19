// lib/mappers/eventMappers.ts
import type { EventDetailsApi } from "../api/events";
import type { EventDetailsCardProps } from "@/components/ui/cards/EventDetailsCard";

/**
 * BottomSheet data shape used by EventWrapper -> EventBottomSheet
 * (Keeps EventWrapper clean)
 */
export type EventBottomSheetData = {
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

// -------------------------
// Helpers
// -------------------------

function formatFaDateTime(input?: string | null): string | undefined {
  if (!input) return undefined;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return undefined;

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(d);
}

function pickActivityName(event: EventDetailsApi): string {
  const a: any = (event as any).activity;

  // new backend: activity object
  if (a && typeof a === "object") {
    if (typeof a.name === "string" && a.name.trim() !== "") return a.name.trim();
  }

  // old backend: activity string (id or label)
  if (typeof a === "string" && a.trim() !== "") return a.trim();

  return "";
}

function pickActivityType(event: EventDetailsApi): string {
  const a: any = (event as any).activity;

  // if backend sends activity object with "type"
  if (a && typeof a === "object") {
    if (typeof a.type === "string" && a.type.trim() !== "") return a.type.trim();
  }

  // fallback if backend uses activityType
  const t: any = (event as any).activityType;
  if (typeof t === "string" && t.trim() !== "") return t.trim();

  // if old backend used activity as string id, return it as "type"
  if (typeof a === "string" && a.trim() !== "") return a.trim();

  return "";
}

function mapLocation(event: EventDetailsApi): {
  latitude?: number;
  longitude?: number;
  locationName: string;
  bottomSheetLabel?: string;
} {
  const loc: any = event.location ?? {};

  const latitude: number | undefined =
    loc.latitude ?? loc.lat ?? loc.y ?? undefined;

  const longitude: number | undefined =
    loc.longitude ?? loc.long ?? loc.lng ?? loc.x ?? undefined;

  let locationName = "مکان روی نقشه";
  let bottomSheetLabel: string | undefined = undefined;

  if (typeof loc.name === "string" && loc.name.trim() !== "") {
    locationName = loc.name.trim();
    bottomSheetLabel = locationName;
  } else if (typeof latitude === "number" && typeof longitude === "number") {
    const coord = `(${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
    locationName = coord;
    bottomSheetLabel = coord;
  }

  return { latitude, longitude, locationName, bottomSheetLabel };
}

function mapMembers(event: EventDetailsApi): Array<{
  id: string;
  name: string;
  avatarUrl?: string;
}> {
  return (event.members ?? []).map((m: any) => {
    // backend might send:
    // 1) { user: { id, profile: { firstName, lastName, avatarUrl } } }
    // 2) { user: { id, firstName, lastName, avatarUrl } }
    // 3) { id, name, avatarUrl }
    const user = m.user ?? m;

    const profile = user.profile ?? {};
    const firstName =
      profile.firstName ?? user.firstName ?? user.givenName ?? "";
    const lastName =
      profile.lastName ?? user.lastName ?? user.familyName ?? "";

    const fromProfileName = `${firstName ?? ""} ${lastName ?? ""}`.trim();
    const fromUserName = user.name ?? m.name ?? "";

    const fullName = fromProfileName || fromUserName || "کاربر بدون نام";

    return {
      id: user.id ?? m.id ?? "",
      name: fullName,
      avatarUrl:
        profile.avatarUrl ?? user.avatarUrl ?? m.avatarUrl ?? undefined,
    };
  });
}

// -------------------------
// Public mappers
// -------------------------

export function mapEventApiToDetailsProps(event: EventDetailsApi): EventDetailsCardProps {
  const members = mapMembers(event);
  const { latitude, longitude, locationName } = mapLocation(event);
  const formattedStart = formatFaDateTime(event.startTime) ?? "";

  return {
    id: event.id,
    name: event.name ?? "",
    description: event.description ?? "",
    activityType: pickActivityType(event),
    startDateTime: formattedStart,
    capacity: event.maxParticipants ?? 0,
    membersCount: event.participantCount ?? members.length ?? 0,
    locationName,
    latitude,
    longitude,
    members,
    initialIsMember: Boolean(event.isMember),
    isHost: (event as any).is_host ?? (event as any).isHost ?? false,
  };
}

/**
 * Use this inside EventWrapper instead of custom mapping logic.
 */
export function mapEventApiToBottomSheetData(event: EventDetailsApi): EventBottomSheetData {
  const { bottomSheetLabel } = mapLocation(event);

  return {
    id: event.id,
    title: event.name ?? "",
    activityName: pickActivityName(event) || undefined,
    location: bottomSheetLabel,
    startTime: formatFaDateTime(event.startTime),
    capacity: event.maxParticipants ?? 0,
    participantsCount: event.participantCount ?? 0,
    initialIsJoined: Boolean(event.isMember),
    isHost: (event as any).is_host ?? (event as any).isHost ?? false,
  };
}
