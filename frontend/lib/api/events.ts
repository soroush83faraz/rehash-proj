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

export type EventDetailsApi = {
  id: string;
  name: string;
  createdAt: string;
  description: string;
  startTime: string;
  maxParticipants: number;
  participantCount: number;
  activity: string;
  host: string;
  location: {
    latitude: number;
    longitude: number;
  } | null;
  members: EventMemberApi[];
  chatId: string;
  isMember: boolean;
};

/**
 * برمی‌گردونه خود JSON رویداد،
 * و اگر درخواست ناموفق باشه، throw می‌کنه.
 */
export async function fetchEventById(id: string): Promise<EventDetailsApi> {
  const res = await apiFetch(`/events/${id}`, {
    method: "GET",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch event ${id} (status ${res.status})`);
  }

  return (await res.json()) as EventDetailsApi;
}
