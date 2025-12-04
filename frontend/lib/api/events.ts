// lib/api/events.ts
"use client";

import { apiFetch } from "@/lib/api"; // adjust path to your api.ts

export type EventMemberApi = {
  role: "HOST" | "MEMBER";
  user: {
    id: string;
    profile: {
      firstName: string;
      lastName: string;
      avatarUrl?: string | null;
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
  chatId: string | null;
  isMember: boolean;
};

export async function fetchEventById(id: string): Promise<EventDetailsApi> {
  const res = await apiFetch(`/events/${id}`);

  if (!res.ok) {
    // backend may return EVENT_NOT_FOUND here; you can inspect res.json() if needed
    throw new Error(`Failed to fetch event ${id} (status ${res.status})`);
  }

  const data = (await res.json()) as EventDetailsApi;
  return data;
}
