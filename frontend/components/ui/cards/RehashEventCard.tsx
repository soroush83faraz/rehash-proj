// src/components/ui/cards/RehashEventCard.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardBody, CardHeader, Chip } from "@heroui/react";
import { useRouter } from "next/navigation";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { useAuthStore } from "@/store/auth";
import { apiFetch } from "@/lib/api";

// =======================
// Types & helpers
// =======================

export type ActivityCategory = "sports" | "fun" | "intellectual";

export interface Activity {
  id: string;
  name: string; // event title (backend: name)
  activityName?: string; // activity.name from backend (optional)
  subcategory: string;
  startTime: string; // e.g. "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰"
  capacity: number;
  memberCount: number;
  lat?: number;
  lng?: number;
  isMember: boolean;

  category: ActivityCategory;
  showActionButton?: boolean;

  // whether current user is host of this event
  isHost?: boolean;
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

export interface RehashEventCardProps {
  activity: Activity;
  isActive?: boolean;
}

const RehashEventCard: React.FC<RehashEventCardProps> = ({
  activity,
  isActive = false,
}) => {
  const router = useRouter();
  const { accessToken } = useAuthStore();

  const [localActivity, setLocalActivity] = useState<Activity>(activity);
  const [isMember, setIsMember] = useState<boolean>(activity.isMember);
  const [isJoining, setIsJoining] = useState(false);
  const showActionButton = activity.showActionButton ?? true;

  useEffect(() => {
    setLocalActivity(activity);
    setIsMember(activity.isMember);
  }, [activity]);

  const isFull =
    localActivity.capacity > 0 &&
    localActivity.memberCount >= localActivity.capacity;

  const [date, time] = useMemo(() => {
    const parts = (localActivity.startTime ?? "").split(" - ");
    return [parts[0] ?? "", parts[1] ?? ""];
  }, [localActivity.startTime]);

  const handleOpenDetails = () => {
    router.push(`/events/${localActivity.id}`);
  };

  const handleJoinClick = async () => {
    if (isMember || isJoining) return;

    if (!accessToken) {
      showRehashToast({
        message: "برای پیوستن به فعالیت باید وارد شوید.",
        type: "warning",
      });
      return;
    }

    if (isFull) {
      showRehashToast({
        message: "ظرفیت این فعالیت تکمیل شده است.",
        type: "warning",
      });
      return;
    }

    try {
      setIsJoining(true);

      const res = await apiFetch(`/events/${localActivity.id}/join`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      if (res.status === 401) {
        showRehashToast({
          message: "جلسه شما منقضی شده است. لطفاً دوباره وارد شوید.",
          type: "error",
        });
        return;
      }

      if (res.ok) {
        setIsMember(true);
        setLocalActivity((prev) => ({
          ...prev,
          memberCount: prev.memberCount + 1,
        }));
        showRehashToast({
          message: "با موفقیت به فعالیت پیوستید.",
          type: "success",
        });
      } else if (res.status === 409) {
        showRehashToast({
          message: "ظرفیت این فعالیت تکمیل شده است.",
          type: "warning",
        });
      } else {
        showRehashToast({
          message: "خطایی در پیوستن به فعالیت رخ داد.",
          type: "error",
        });
      }
    } catch {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  };

  // line 2 label: prefer backend activity.name, fallback to category label
  const activityLabel =
    localActivity.activityName && localActivity.activityName.trim().length > 0
      ? localActivity.activityName
      : getCategoryLabel(localActivity.category);

  // right chip label
  const statusLabel = isMember
    ? localActivity.isHost
      ? "میزبان"
      : "مهمان"
    : "عضو نیستی!";

  return (
    <Card
      shadow="none"
      radius="lg"
      // IMPORTANT: no isPressable, no onPress -> prevents nested button issue
      className={[
        "w-100 rounded-[28px] m-0.5 border transition-all duration-300",
        "hover:shadow-lg hover:-translate-y-0.5 shadow-sm",
        "bg-white",
        isActive ? "border-[#40CF11]" : "border-transparent",
      ].join(" ")}
    >
      {/* Make the whole card clickable via a wrapper div */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleOpenDetails}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpenDetails();
          }
        }}
        className={[
          "cursor-pointer",
          "focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0",
        ].join(" ")}
      >
        <CardHeader className="pt-4 pb-1 px-4 flex items-center gap-4">
          {/* category icon */}
          <div className="w-[54px] h-[54px] rounded-full border-2 border-[#40CF11] flex items-center justify-center text-2xl bg-white shrink-0">
            {getCategoryEmoji(localActivity.category)}
          </div>

          {/* center: activity info */}
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            {/* Line 1: title */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#071D1D] truncate text-right w-full">
                {localActivity.name}
              </span>
            </div>

            {/* Line 2 */}
            <div className="mt-1 flex justify-start">
              <Chip
                size="sm"
                radius="full"
                variant="bordered"
                className="border-[#40CF11] text-[#2F7021] bg-[#E8FAE2]"
              >
                {activityLabel}
              </Chip>
            </div>

            {/* Line 3 */}
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-gray-600">
              {date && (
                <span className="flex items-center gap-1">
                  <span>📅</span>
                  <span>{date}</span>
                </span>
              )}

              {time && (
                <span className="flex items-center gap-1">
                  <span>⏰</span>
                  <span>{time}</span>
                </span>
              )}

              <span className="flex items-center gap-1">
                <span>👥</span>
                <span>
                  {localActivity.memberCount}/{localActivity.capacity} نفر
                </span>
              </span>
            </div>
          </div>

          {/* right: status chip + arrow */}
          <div className="flex flex-col items-center justify-between h-[68px] shrink-0">
            <Chip
              size="sm"
              radius="full"
              className="bg-[#F4F4F4] text-gray-700 text-[11px]"
            >
              {statusLabel}
            </Chip>

            <span className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 text-lg">
              ›
            </span>
          </div>
        </CardHeader>

        {/* Action button area */}
        {showActionButton && (
          <CardBody className="pb-3 pt-0 px-4">
            {/* stop navigation when clicking inside the action area */}
            <div
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="w-full"
            >
              <RehashButton
                text={
                  isMember
                    ? "شما عضو این فعالیت هستید"
                    : isFull
                    ? "ظرفیت تکمیل شده"
                    : "پیوستن"
                }
                customColor={isMember ? "white" : "green"}
                isBordered={isMember}
                customSize="medium"
                isFullWidth
                isLoading={isJoining}
                disabled={isMember || isFull}
                onClick={(e) => {
                  e.stopPropagation();
                  handleJoinClick();
                }}
              />
            </div>
          </CardBody>
        )}
      </div>
    </Card>
  );
};

export default RehashEventCard;
