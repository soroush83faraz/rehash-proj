// lib/api/events.ts
import { apiFetch } from "@/lib/api";

export type EventActivityApi = {
  id: string;
  name: string;
  type: "SPORTS" | "FUN" | "INTELLECTUAL" | "OTHER";
};

export type EventMemberApi = {
  /** ✅ this is EventMember row id (used by /remove and /allow) */
  id: string;
  role: "HOST" | "PARTICIPANT" | "REMOVED";
  profile: {
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
  /** ⚠️ backend currently does NOT return userId */
  userId?: string;
};

export type EventDetailsApi = {
  id: string;
  name: string;
  createdAt: string;
  description: string;
  startTime: string;
  maxParticipants: number;
  participantCount: number;
  activity: EventActivityApi | null;
  location: { latitude: number; longitude: number } | null;
  members: EventMemberApi[];
  chatId: string;
  isHost: boolean;
  isMember: boolean;
};

export async function fetchEventById(id: string): Promise<EventDetailsApi> {
  const res = await apiFetch(`/events/${id}`, { method: "GET" });
  if (!res.ok) throw new Error(`Failed to fetch event ${id} (${res.status})`);
  return (await res.json()) as EventDetailsApi;
}
