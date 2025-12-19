// lib/api/events.ts
import { apiFetch } from "@/lib/api";

export type EventMemberApi = {
  role: "HOST" | "PARTICIPANT";
  user: {
    id: string;
    profile: {
      firstName: string | null;
      lastName: string | null;
      avatarUrl: string | null;
    };
  };
};

export type EventActivityApi = {
  id?: string;
  type?: string;
  name: string;
  // add any other keys you actually get from backend
  // e.g. category?: string;
};


export type EventDetailsApi = {
  id: string;
  name: string;
  createdAt: string;
  description: string;
  startTime: string;
  maxParticipants: number;
  participantCount: number;

  // ✅ FIX: was string, now object (or null/undefined depending on backend)
  activity: EventActivityApi | null;

  host: string;

  is_host?: boolean;

  location: {
    latitude: number;
    longitude: number;
  } | null;
  members: EventMemberApi[];
  chatId: string;
  isMember: boolean;
};

export async function fetchEventById(id: string): Promise<EventDetailsApi> {
  const res = await apiFetch(`/events/${id}`, { method: "GET" });

  if (!res.ok) {
    throw new Error(`Failed to fetch event ${id} (status ${res.status})`);
  }

  return (await res.json()) as EventDetailsApi;
}
