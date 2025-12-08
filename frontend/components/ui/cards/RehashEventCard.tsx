// src/components/ui/cards/RehashEventCard.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Card, CardBody, CardHeader, Chip } from "@heroui/react";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashText from "@/components/ui/typography/RehashText";
import EventDetailsCard, {
  type EventDetailsCardProps,
} from "@/components/ui/cards/EventDetailsCard";
import { apiFetch } from "@/lib/api";
import { mapEventApiToDetailsProps } from "@/lib/mappers/eventMappers";
import type { EventDetailsApi } from "@/lib/api/events";
import { useAuthStore } from "@/store/auth";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

// =======================
// Types & helpers
// =======================

export type ActivityCategory = "sports" | "fun" | "intellectual";

export interface Activity {
  id: string;
  name: string;
  category: ActivityCategory;
  subcategory: string;
  startTime: string; // e.g. "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰"
  capacity: number;
  memberCount: number;
  lat?: number;
  lng?: number;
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

export interface RehashEventCardProps {
  activity: Activity;
  isActive?: boolean;
}

const RehashEventCard: React.FC<RehashEventCardProps> = ({
  activity,
  isActive = false,
}) => {
  const { accessToken } = useAuthStore();

  // local activity state (for memberCount updates)
  const [localActivity, setLocalActivity] = useState<Activity>(activity);
  const [isMember, setIsMember] = useState<boolean>(activity.isMember);
  const [isJoining, setIsJoining] = useState(false);

  // details state
  const [showDetails, setShowDetails] = useState(false);
  const [details, setDetails] = useState<EventDetailsCardProps | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // sync when activity changes (e.g. new event)
  useEffect(() => {
    setLocalActivity(activity);
    setIsMember(activity.isMember);
  }, [activity]);

  const isFull =
    localActivity.capacity > 0 &&
    localActivity.memberCount >= localActivity.capacity;

  const [date, time] = localActivity.startTime.split(" - ");

  // 🔹 join logic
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
    } catch (err) {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  };

  // 🔹 open details (fetch + show EventDetailsCard)
  const handleOpenDetails = async () => {
    if (detailsLoading) return;

    if (!accessToken) {
      setDetailsError("برای مشاهده جزئیات این فعالیت باید وارد شوید.");
      setShowDetails(true);
      return;
    }

    setDetailsError(null);
    setDetailsLoading(true);

    try {
      const res = await apiFetch(`/events/${localActivity.id}`);

      if (res.status === 401) {
        setDetailsError("جلسه شما منقضی شده است. لطفاً دوباره وارد شوید.");
        setShowDetails(true);
        return;
      }

      if (!res.ok) {
        if (res.status === 404) {
          setDetailsError("این فعالیت یافت نشد.");
        } else {
          setDetailsError("خطایی در دریافت اطلاعات فعالیت رخ داد.");
        }
        setShowDetails(true);
        return;
      }

      const data = (await res.json()) as EventDetailsApi;

      let mapped = mapEventApiToDetailsProps(data);

      // مطمئن شو کارت می‌داند کاربر عضو است اگر از قبل join کرده
      mapped = {
        ...mapped,
        initialIsMember: isMember || mapped.initialIsMember,
        isHost: (data as any).is_host ?? (data as any).isHost ?? mapped.isHost,
      };

      setDetails(mapped);
      setShowDetails(true);
    } catch (err) {
      console.error("Error loading event details", err);
      setDetailsError("ارتباط با سرور برقرار نشد.");
      setShowDetails(true);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
  };

  // =======================
  // Render – details mode
  // =======================
  if (showDetails) {
    return (
      <div className="w-full h-full">
        {detailsLoading && (
          <RehashText className="text-center text-sm text-gray-500">
            در حال بارگذاری جزئیات فعالیت...
          </RehashText>
        )}

        {detailsError && !detailsLoading && (
          <RehashText className="text-center text-sm text-red-600">
            {detailsError}
          </RehashText>
        )}

        {!detailsLoading && !detailsError && details && (
          <EventDetailsCard {...details} onClose={handleCloseDetails} />
        )}
      </div>
    );
  }

  // =======================
  // Render – summary card
  // =======================
  return (
    <Card
      shadow="none"
      radius="lg"
      className={[
        "w-100 rounded-[28px] m-0.5 border transition-all duration-300",
        "hover:shadow-lg hover:-translate-y-0.5 shadow-sm",
        isActive ? "border-[#40CF11]" : "border-transparent",
        "bg-white",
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
          {/* title – clickable span (not button) */}
          <div className="flex items-center justify-between gap-2">
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                handleOpenDetails();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpenDetails();
                }
              }}
              className="font-semibold text-sm text-[#071D1D] truncate text-right w-full hover:underline cursor-pointer"
            >
              {localActivity.name}
            </span>
          </div>

          {/* category + date + time + members */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
            <Chip
              size="sm"
              radius="full"
              variant="bordered"
              className="border-[#40CF11] text-[#2F7021] bg-[#E8FAE2]"
            >
              {getCategoryLabel(localActivity.category)}
            </Chip>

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

        {/* right: chip + arrow */}
        <div className="flex flex-col items-center justify-between h-[68px] shrink-0">
          <Chip
            size="sm"
            radius="full"
            className="bg-[#F4F4F4] text-gray-700 text-[11px]"
          >
            {isMember ? "عضو" : "مهمان"}
          </Chip>
          <span className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 text-lg">
            ›
          </span>
        </div>
      </CardHeader>

      <CardBody className="pb-3 pt-0 px-4">
        {/* join button */}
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
      </CardBody>
    </Card>
  );
};

export default RehashEventCard;
