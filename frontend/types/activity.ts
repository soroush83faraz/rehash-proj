// types/activity.ts

export const ActivityType = {
  SPORTS: "SPORTS",
  FUN: "FUN",
  INTELLECTUAL: "INTELLECTUAL",
} as const;

export type ActivityType = keyof typeof ActivityType;

// اگر لازم شد از مقدار استفاده کنی:
export type ActivityTypeValue = (typeof ActivityType)[ActivityType];
