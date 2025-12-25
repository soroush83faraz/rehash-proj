import type { ActivityCategory, Event } from "@/types/event";

/** Request body برای /events/search */
export type SearchEventsRequest = {
  location: {
    lat: number;
    long: number;
    dist: number;
  };
  filter?: {
    activity?: string[];
    type?: ActivityCategory;
    dateFrom?: string;
    dateTo?: string;
    excludePast?: boolean;
    is_member?: boolean | null;
  };
  pagination: {
    cursor: number;
    limit: number;
  };
  fields?: string[];
};

/** Response item از /events/search */
export type SearchEventsResponseItem = {
  id: string;
  name: string;
  description?: string | null;

  startTime?: string;

  // ✅ این دو تا طبق داک حتماً وجود دارند
  participantCount: number;
  maxParticipants: number;

  activity?: {
    id: string;
    name: string;
    type: string; // ممکن است SPORTS/FUN/INTELLECTUAL یا legacy باشد
  };

  location: {
    lat: number;
    long: number;
    distance: number;
  };

  isHost: boolean;
  isMember: boolean;

  icon?: string | null;
};

function normalizeCategory(input?: string | null): ActivityCategory | undefined {
  const v = (input ?? "").trim();
  if (!v) return undefined;

  // رسمی uppercase
  if (v === "SPORTS" || v === "FUN" || v === "INTELLECTUAL") return v;

  // legacy lowercase
  const lower = v.toLowerCase();
  if (lower === "sports") return "SPORTS";
  if (lower === "fun") return "FUN";
  if (lower === "intellectual") return "INTELLECTUAL";

  return undefined;
}

/**
 * ✅ تبدیل raw API item به مدل واحد Event
 * اینجا participantCount و maxParticipants حتماً set می‌شود
 */
export function mapApiItemToEvent(e: SearchEventsResponseItem): Event {
  return {
    id: e.id,
    name: e.name,
    description: e.description ?? null,

    activity: e.activity
      ? { id: e.activity.id, name: e.activity.name, type: e.activity.type }
      : undefined,

    location: {
      lat: e.location.lat,
      long: e.location.long,
      distance: e.location.distance,
    },

    startTime: e.startTime,

    // ✅ حیاتی: فیلدهای اجباری Event
    participantCount: Number.isFinite(e.participantCount) ? e.participantCount : 0,
    maxParticipants: Number.isFinite(e.maxParticipants) ? e.maxParticipants : 0,

    // اینا optional هستند اما بهتر است ست شوند
    isMember: !!e.isMember,
    isHost: !!e.isHost,

    category: normalizeCategory(e.activity?.type),

    icon: e.icon ?? undefined,
  };
}
