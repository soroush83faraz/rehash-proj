// lib/mappers/eventMappers.ts
import type { EventDetailsApi } from "../api/events";
import type { EventDetailsCardProps } from "@/components/ui/cards/EventDetailsCard";

export function mapEventApiToDetailsProps(
  event: EventDetailsApi,
): EventDetailsCardProps {
  // ---- Members mapping (defensive) ----
  const members = (event.members ?? []).map((m: any) => {
    // backend might send:
    // 1) { user: { id, profile: { firstName, lastName, avatarUrl } } }
    // 2) { user: { id, firstName, lastName, avatarUrl } }
    // 3) { id, name, avatarUrl }
    const user = m.user ?? m;

    const profile = user.profile ?? {};
    const firstName =
      profile.firstName ?? user.firstName ?? (user.givenName ?? "");
    const lastName =
      profile.lastName ?? user.lastName ?? (user.familyName ?? "");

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

  // ---- Location mapping (support lat/long & latitude/longitude & name) ----
  const loc: any = event.location ?? {};
  const latitude: number | undefined =
    loc.latitude ?? loc.lat ?? loc.y ?? undefined;
  const longitude: number | undefined =
    loc.longitude ?? loc.long ?? loc.x ?? undefined;

  let locationName: string;
  if (typeof loc.name === "string" && loc.name.trim() !== "") {
    locationName = loc.name;
  } else if (
    typeof latitude === "number" &&
    typeof longitude === "number"
  ) {
    locationName = `(${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
  } else {
    locationName = "مکان روی نقشه";
  }

  // ---- Time formatting ----
  const formattedStart =
    event.startTime &&
    new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(event.startTime));

  return {
    id: event.id,
    name: event.name ?? "",
    description: event.description ?? "",
    activityType: (event as any).activity ?? (event as any).activityType ?? "",
    startDateTime: formattedStart || "",
    // 🔴 fixed line: only use maxParticipants because EventDetailsApi has no "capacity"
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
