"use client";

import { Image } from "@heroui/react";
import { Activity } from "../activitymodel";

export interface ActivityCardProps {
  activity: Activity;
  isSelected: boolean;
  isLoading: boolean;
  onToggle: () => void;
}

export function ActivityCard({
  activity,
  isSelected,
  isLoading,
  onToggle,
}: ActivityCardProps) {
  return (
    <button
      onClick={onToggle}
      disabled={isLoading}
      className={`
        group relative overflow-hidden rounded-2xl transition-all duration-200 
        active:scale-[0.97]

        ${isSelected ? "border-[3px] border-[#17C964]" : "border-[1.5px] border-black/10"}

      `}

    >
      {/* Image wrapper */}
      <div
        className="relative w-full overflow-hidden rounded-2xl"
        style={{
          aspectRatio: "1",
        }}
      >
        {/* Actual image */}
        <Image
          src={activity.imageUrl}
          alt={activity.name}
          removeWrapper
          radius="none"
          className="
            w-full h-full object-cover 
            transition-transform duration-300 
            group-hover:scale-105
          "
        />
        <div/>

        {/* Selected overlay */}
        {isSelected && (
          <>
            <div
              className="
                absolute top-2 left-2 rounded-full flex items-center justify-center
              "
            />
            <div/>
          </>
        )}
      </div>

      {/* Name */}
      <div className="px-2 pb-2 pt-1 text-right">
        <span>
          {activity.name}
        </span>
      </div>
    </button>
  );
}

export default ActivityCard;
