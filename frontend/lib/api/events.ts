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

/** Computed lifecycle state, single source of truth from the server. */
export type EventStateApi = "NOT_STARTED" | "TAKING_PLACE" | "ENDED";

export type EventDetailsApi = {
  id: string;
  name: string;
  createdAt: string;
  description: string;
  startTime: string;
  /** ISO end time (auto-end boundary); may be null for legacy rows */
  endTime: string | null;
  maxParticipants: number;
  participantCount: number;
  activity: EventActivityApi | null;
  location: { latitude: number; longitude: number } | null;
  members: EventMemberApi[];
  /** computed: NOT_STARTED | TAKING_PLACE | ENDED */
  state: EventStateApi;
  hasEnded: boolean;
  chatId: string;
  isHost: boolean;
  isMember: boolean;
};

export async function fetchEventById(id: string): Promise<EventDetailsApi> {
  const res = await apiFetch(`/events/${id}`, { method: "GET" });
  if (!res.ok) throw new Error(`Failed to fetch event ${id} (${res.status})`);
  return (await res.json()) as EventDetailsApi;
}

/** A single review as returned by GET /events/:id/reviews/all */
export type EventReviewListItemApi = {
  id: string;
  rating: number;
  description: string | null;
  createdAt: string;
  profile: {
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  } | null;
  isMine: boolean;
};

export type EventReviewsResponseApi = {
  reviews: EventReviewListItemApi[];
  count: number;
  average: number;
};

export async function fetchEventReviews(
  id: string
): Promise<EventReviewsResponseApi> {
  const res = await apiFetch(`/events/${id}/reviews/all`, { method: "GET" });
  if (!res.ok) throw new Error(`Failed to fetch reviews for ${id} (${res.status})`);
  return (await res.json()) as EventReviewsResponseApi;
}

/** Delete the caller's own review for an event (DELETE /events/:id/reviews). */
export async function deleteEventReview(id: string): Promise<void> {
  const res = await apiFetch(`/events/${id}/reviews`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Failed to delete review for ${id} (${res.status})`);
}
