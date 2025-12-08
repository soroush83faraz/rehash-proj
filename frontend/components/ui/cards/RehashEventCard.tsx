"use client";

import React, { useState } from "react";
import { Card, CardBody, CardHeader, Chip } from "@heroui/react";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";

import EventDetailsCard, {
  type EventDetailsCardProps,
} from "@/components/ui/cards/EventDetailsCard";
import { apiFetch } from "@/lib/api";
import { mapEventApiToDetailsProps } from "@/lib/mappers/eventMappers";
import type { EventDetailsApi } from "@/lib/api/events";

// =======================
// Types & helpers
// =======================

export type ActivityCategory = "sports" | "fun" | "intellectual";

export interface Activity {
  id: string;
  name: string;
  category: ActivityCategory;
  subcategory: string;
  startTime: string; // expected like: "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰" (date - time)
  capacity: number;
  memberCount: number;
  lat?: number;
  lng?: number;
  isMember: boolean;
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

const getRoleLabel = (isMember: boolean, isHost?: boolean) => {
  if (isHost) return "میزبان";
  if (isMember) return "عضو";
  return "مهمان";
};

// =======================
// Component
// =======================

export interface RehashEventCardProps {
  activity: Activity;

  /** Optional: if you want the details card to be able to close the sheet */
  onCloseSheet?: () => void;
}

const RehashEventCard: React.FC<RehashEventCardProps> = ({
  activity,
  onCloseSheet,
}) => {
  // local state derived from activity
  const [isJoined, setIsJoined] = useState<boolean>(activity.isMember);
  const [memberCount, setMemberCount] = useState<number>(activity.memberCount);
  const [isJoining, setIsJoining] = useState(false);

  // details-mode state
  const [showDetails, setShowDetails] = useState(false);
  const [details, setDetails] = useState<EventDetailsCardProps | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const isFull =
    typeof activity.capacity === "number" &&
    activity.capacity > 0 &&
    memberCount >= activity.capacity;

  // Handle joining the event
  async function handleJoinClick() {
    if (isJoined || isJoining) return;

    if (isFull) {
      showRehashToast({
        message: "ظرفیت این فعالیت تکمیل شده است.",
        type: "warning",
      });
      return;
    }

    try {
      setIsJoining(true);

      const res = await apiFetch(`/events/${activity.id}/join`, {
        method: "POST",
        body: JSON.stringify({}), // omit if backend doesn't need body
      });

      if (res.ok) {
        setIsJoined(true);
        setMemberCount((prev) => prev + 1);

        // اگر قبلاً جزئیات لود شده، کارت جزئیات هم بداند عضو شده‌ایم
        if (details) {
          setDetails({
            ...details,
            initialIsMember: true,
          });
        }

        showRehashToast({
          message: "با موفقیت به فعالیت پیوستید.",
          type: "success",
        });
        return;
      }

      if (res.status === 409) {
        showRehashToast({
          message: "ظرفیت این فعالیت تکمیل شده است.",
          type: "warning",
        });
        return;
      }

      showRehashToast({
        message: "خطایی رخ داد. لطفاً دوباره تلاش کنید.",
        type: "error",
      });
    } catch (err) {
      showRehashToast({
        message: "اتصال به سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  }

  // Fetch + open details card
  async function handleOpenDetails() {
    if (detailsLoading) return;

    setShowDetails(true); // بلافاصله وارد مود جزئیات شو
    setDetailsError(null);
    setDetailsLoading(true);

    try {
      const res = await apiFetch(`/events/${activity.id}`);

      if (!res.ok) {
        if (res.status === 404) {
          setDetailsError("این فعالیت یافت نشد.");
        } else {
          setDetailsError("خطایی در دریافت اطلاعات فعالیت رخ داد.");
        }
        return;
      }

      const data = (await res.json()) as EventDetailsApi;

      let mapped = mapEventApiToDetailsProps(data);

      // از قبل عضو بوده‌ایم → کارت جزئیات هم این را بداند
      mapped = {
        ...mapped,
        initialIsMember: isJoined || mapped.initialIsMember,
      };

      setDetails(mapped);
    } catch (err) {
      setDetailsError("ارتباط با سرور برقرار نشد.");
    } finally {
      setDetailsLoading(false);
    }
  }

  // When user taps back in the details card
  const handleCloseDetails = () => {
    setShowDetails(false);
  };

  // Split date/time safely
  const [datePartRaw, timePartRaw] = activity.startTime.split(" - ");
  const datePart = datePartRaw || "";
  const timePart = timePartRaw || "";

  // ========================
  // Render: details mode
  // ========================
  if (showDetails) {
    return (
      <div className="w-full">
        {detailsLoading && (
          <RehashText className="text-center text-sm text-gray-500">
            در حال بارگذاری جزئیات فعالیت...
          </RehashText>
        )}

        {detailsError && (
          <RehashText className="text-center text-sm text-red-600">
            {detailsError}
          </RehashText>
        )}

        {!detailsLoading && !detailsError && details && (
          <EventDetailsCard
            {...details}
            onClose={handleCloseDetails}
            // اگر دوست داشتی، اینجا می‌توانی isHost را هم پاس بدهی وقتی mapper آن را برگرداند
          />
        )}
      </div>
    );
  }

  // ========================
  // Render: summary card mode
  // ========================
  return (
    <Card
      shadow="none"
      radius="lg"
      isPressable
      onPress={handleOpenDetails}
      className={[
        "w-full rounded-[28px] m-0.5 border transition-all duration-300",
        "hover:shadow-lg hover:-translate-y-0.5 shadow-sm",
        "border-transparent bg-white",
        "focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0",
      ].join(" ")}
    >
      <CardHeader className="pt-4 pb-1 px-4 flex items-center gap-4">
        {/* category icon */}
        <div className="w-[54px] h-[54px] rounded-full border-2 border-[#40CF11] flex items-center justify-center text-2xl bg-white shrink-0">
          {getCategoryEmoji(activity.category)}
        </div>

        {/* middle: activity details */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {/* title */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenDetails();
              }}
              className="font-semibold text-sm text-[#071D1D] truncate text-right w-full hover:underline"
            >
              {activity.name}
            </button>
          </div>

          {/* category + date + time + members */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
            <Chip
              size="sm"
              radius="full"
              variant="bordered"
              className="border-[#40CF11] text-[#2F7021] bg-[#E8FAE2]"
            >
              {getCategoryLabel(activity.category)}
            </Chip>

            {datePart && (
              <span className="flex items-center gap-1">
                <span>📅</span>
                <span>{datePart}</span>
              </span>
            )}

            {timePart && (
              <span className="flex items-center gap-1">
                <span>⏰</span>
                <span>{timePart}</span>
              </span>
            )}

            <span className="flex items-center gap-1">
              <span>👥</span>
              <span>
                {memberCount}/{activity.capacity} نفر
              </span>
            </span>
          </div>
        </div>

        {/* right side: role badge + arrow */}
        <div className="flex flex-col items-center justify-between h-[68px] shrink-0">
          <Chip
            size="sm"
            radius="full"
            className="bg-[#F4F4F4] text-gray-700 text-[11px]"
          >
            {getRoleLabel(isJoined, activity.isHost)}
          </Chip>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDetails();
            }}
            className="w-7 h-7 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 text-lg focus:outline-none focus-visible:outline-none"
          >
            ›
          </button>
        </div>
      </CardHeader>

      <CardBody className="pb-3 pt-0 px-4">
        {/* join button */}
        <RehashButton
          text={
            isJoined ? "شما عضو هستید" : isFull ? "ظرفیت تکمیل شده" : "پیوستن"
          }
          customColor={isJoined ? "white" : "green"}
          isBordered={isJoined}
          customSize="medium"
          isFullWidth
          isLoading={isJoining}
          disabled={isJoined || isFull}
          onClick={(e) => {
            // avoid triggering card onPress
            e.stopPropagation();
            handleJoinClick();
          }}
        />
      </CardBody>
    </Card>
  );
};

export default RehashEventCard;
