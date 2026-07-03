// Shared shapes for the profile trust read-cluster
// (GET /profile/{id|me}/summary · /reviews · /events).

export type HostRating = { average: number; count: number };

export type HostSummary = {
  rating: HostRating | null;
  eventsHosted: number;
  eventsCompleted: number;
  memberSince: string | null;
  lastHostedAt: string | null;
  reach: { people: number; repeat: number };
};

export type HostReview = {
  id: string;
  rating: number;
  description: string | null;
  createdAt: string | null;
  eventName: string | null;
  reviewer: { name: string; nickname: string | null; avatarUrl: string | null };
};

export type HostEventItem = {
  id: string;
  name: string;
  startTime: string | null;
  hasEnded: boolean;
  maxParticipants: number;
  participantCount: number;
  activity: {
    id: string;
    name: string;
    type: string;
    showcaseImageUrl: string | null;
  } | null;
};

export type HostEventsData = { upcoming: HostEventItem[]; past: HostEventItem[] };
