export type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL";
export type MemberFilter = "ALL" | "MEMBER" | "NOT_MEMBER";

export type Event = {
  id: string;
  name: string;
  description?: string | null;

  activity?: {
    id: string;
    name: string;
    type: string;
  };

  location?: {
    lat: number;
    long: number;
    distance?: number;
  };

  startTime?: string;
  endTime?: string | null;

  /** server-computed lifecycle, single source of truth */
  state?: "NOT_STARTED" | "TAKING_PLACE" | "ENDED";
  hasEnded?: boolean;

  // ✅ اینا باید حتماً باشن
  participantCount: number;
  maxParticipants: number;

  category?: ActivityCategory;
  isMember?: boolean;
  isHost?: boolean;

  icon?: string;
  showActionButton?: boolean;
};
