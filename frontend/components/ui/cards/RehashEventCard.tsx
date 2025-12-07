"use client";

import React from "react";
import { Card, CardBody, CardHeader, Chip } from "@heroui/react";

// =======================
// Types & helpers
// =======================

export type ActivityCategory = "sports" | "fun" | "intellectual";

export interface Activity {
  id: string;
  name: string;
  category: ActivityCategory;
  subcategory: string;
  startTime: string; // "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰"
  capacity: number;
  memberCount: number;
  lat: number;
  lng: number;
  isMember: boolean;
}

const getCategoryEmoji = (category: ActivityCategory) => {
  switch (category) {
    case "sports":
      return "🏆";
    case "fun":
      return "🥳";
    case "intellectual":
      return "📖";
    default:
      return "📌";
  }
};

const getCategoryLabel = (category: ActivityCategory) => {
  switch (category) {
    case "sports":
      return "ورزشی";
    case "fun":
      return "خوش‌گذرونی";
    case "intellectual":
      return "فکری / فرهنگی";
  }
};

// =======================
// Component
// =======================

export interface ActivityCardProps {
  activity: Activity;
  isActive?: boolean;
  onPress?: (activity: Activity) => void;
}

const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  isActive = false,
  onPress,
}) => {
  const [date, time] = activity.startTime.split(" - ");

  return (
    <Card  
      shadow="none"
      radius="lg"
      isPressable
      onPress={() => onPress?.(activity)}
      className={[
        "w-100 rounded-[28px] m-0.5 border transition-all duration-300",
        "hover:shadow-lg hover:-translate-y-0.5 shadow-sm",
        "border-transparent bg-white",
        "focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0",
      ].join(" ")}
    >
      <CardHeader className="pt-4 pb-1 px-4 flex items-center gap-4">
        <div className="w-[54px] h-[54px] rounded-full border-2 border-[#40CF11] flex items-center justify-center text-2xl bg-white shrink-0">
          {getCategoryEmoji(activity.category)}
        </div>

        {/* وسط: جزئیات فعالیت */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {/* عنوان */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-sm text-[#071D1D] truncate">
              {activity.name}
            </h2>
          </div>

          {/* دسته + تاریخ + زمان + نفرات */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
            <Chip
              size="sm"
              radius="full"
              variant="bordered"
              className="border-[#40CF11] text-[#2F7021] bg-[#E8FAE2]"
            >
              {getCategoryLabel(activity.category)}
            </Chip>

            <span className="flex items-center gap-1">
              <span>📅</span>
              <span>{date}</span>
            </span>

            <span className="flex items-center gap-1">
              <span>⏰</span>
              <span>{time}</span>
            </span>

            <span className="flex items-center gap-1">
              <span>👥</span>
              <span>
                {activity.memberCount}/{activity.capacity} نفر
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between h-[68px] shrink-0">
          <Chip
            size="sm"
            radius="full"
            className="bg-[#F4F4F4] text-gray-700 text-[11px]"
          >
            {activity.isMember ? "عضو" : "میزبان"}
          </Chip>
            <span className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 text-lg focus:outline-none focus-visible:outline-none">›</span>
        </div>
      </CardHeader>

      <CardBody className="pb-3 pt-0 px-4" />
    </Card>
  );
};

export default ActivityCard;
