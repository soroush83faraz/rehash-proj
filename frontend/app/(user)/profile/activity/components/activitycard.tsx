"use client";

import { Image } from "@heroui/react";
import { Check } from "lucide-react";

// ✅ Match backend shape (id, name, showcaseImageUrl)
export type Activity = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
  // optional if you also have category in some places
  category?: "SPORTS" | "FUN" | "INTELLECTUAL";
};

export interface ActivityCardProps {
  activity: Activity;
  isSelected: boolean;
  isLoading: boolean;
  onToggle?: () => void;
}

export function ActivityCard({
  activity,
  isSelected,
  isLoading,
  onToggle,
}: ActivityCardProps) {
  // ✅ Use backend field; keep compatibility if some old data still uses imageUrl
  const src =
    activity.showcaseImageUrl ||
    (activity as any).imageUrl ||
    "https://picsum.photos/500/500";

  return (
    <button
      onClick={onToggle}
      disabled={isLoading}
      className={`
        group relative overflow-hidden rounded-2xl transition-all duration-200
        active:scale-[0.97]
        bg-surface
        ${isSelected ? "border-[3px] border-accent" : "border-[1.5px] border-line"}
      `}
    >
      {/* Image wrapper */}
      <div
        className="relative w-full overflow-hidden rounded-2xl"
        style={{ aspectRatio: "1" }}
      >
        <Image
          src={src}
          alt={activity.name}
          removeWrapper
          radius="none"
          className="
            w-full h-full object-cover
            transition-transform duration-300
            group-hover:scale-105
          "
        />

        {/* Selected overlay */}
        {isSelected && (
          <div className="absolute inset-0 bg-accent/20 pointer-events-none" />
        )}

        {/* Selected check badge */}
        {isSelected && (
          <div className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-on-accent shadow-sm">
            <Check className="h-4 w-4" strokeWidth={3} />
          </div>
        )}
      </div>

      {/* Name under image */}
      <div className="px-2 pb-2 pt-2 text-right">
        <span className="block text-sm font-semibold text-content leading-5 line-clamp-2">
          {activity.name}
        </span>
      </div>
    </button>
  );
}

export default ActivityCard;
