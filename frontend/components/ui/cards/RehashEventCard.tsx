"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardBody, CardHeader, Chip } from "@heroui/react";
import { useRouter } from "next/navigation";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { useAuthStore } from "@/store/auth";
import { apiFetch } from "@/lib/api";

import type { Event, ActivityCategory } from "@/types/event";
import { gregorianToJalali } from "@/app/utils/date";

// =======================
// Helpers
// =======================

function getCategoryEmoji(category: ActivityCategory) {
  switch (category) {
    case "SPORTS":
      return "🏆";
    case "FUN":
      return "🥳";
    case "INTELLECTUAL":
      return "📖";
  }
}

function getCategoryLabel(category: ActivityCategory) {
  switch (category) {
    case "SPORTS":
      return "ورزشی";
    case "FUN":
      return "خوش‌گذرونی";
    case "INTELLECTUAL":
      return "فکری / فرهنگی";
  }
}

// =======================
// Component
// =======================

export interface RehashEventCardProps {
  activity: Event;
  isActive?: boolean;
  showActionButton?: boolean;
}

const RehashEventCard: React.FC<RehashEventCardProps> = ({
  activity,
  isActive = false,
  showActionButton,
}) => {
  const router = useRouter();
  const { accessToken } = useAuthStore();

  const [localActivity, setLocalActivity] = useState<Event>(activity);
  const [isMember, setIsMember] = useState<boolean>(!!activity.isMember);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    setLocalActivity(activity);
    setIsMember(!!activity.isMember);
  }, [activity]);

  const isFull =
    localActivity.maxParticipants > 0 &&
    localActivity.participantCount >= localActivity.maxParticipants;

  const [date, time] = useMemo(() => {
    const st = localActivity.startTime ?? "";
    if (!st) return ["", ""];

    if (st.includes(" - ")) {
      const [d, t] = st.split(" - ");
      return [d ?? "", t ?? ""];
    }

    const [d, t] = st.split(" ");
    return [d ?? "", (t ?? "").slice(0, 5)];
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

      if (!res.ok) throw new Error();

      setIsMember(true);
      setLocalActivity((prev) => ({
        ...prev,
        participantCount: prev.participantCount + 1,
      }));

      showRehashToast({
        message: "با موفقیت به فعالیت پیوستید.",
        type: "success",
      });
    } catch {
      showRehashToast({
        message: "خطا در پیوستن به فعالیت",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  };

  const category = localActivity.category ?? "FUN";

  const activityLabel =
    localActivity.activity?.name?.trim() || getCategoryLabel(category);

  const statusLabel = isMember
    ? localActivity.isHost
      ? "میزبان"
      : "مهمان"
    : "عضو نیستی!";

  const actionEnabled =
    showActionButton ?? localActivity.showActionButton ?? true;

  return (
    <Card
      shadow="none"
      radius="none"
      className={`max-w-96 w-full m-0.5 
    rounded-[28px] 
    bg-white 
    border 
    transition-all duration-300 
    shadow-[0_8px_30px_rgba(0,0,0,0.08)]
    hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)]
    hover:-translate-y-0.5
    ${isActive ? "border-[#40CF11]" : "border-transparent"}`}
    >
      <div role="button" tabIndex={0} onClick={handleOpenDetails}>
        <CardHeader className="pt-4 pb-1 px-4 flex items-center gap-4">
          <div className="w-[54px] h-[54px] rounded-full border-2 border-[#40CF11] flex items-center justify-center text-2xl">
            {getCategoryEmoji(category)}
          </div>

          <div className="flex-1 flex flex-col gap-1">
            <span className="font-semibold text-sm truncate">
              {localActivity.name}
            </span>

            <Chip size="sm" radius="full">
              {activityLabel}
            </Chip>

            <div className="flex gap-3 text-[11px] text-gray-600">
              {date && <span>📅 {gregorianToJalali(date)}</span>}

              {time && <span>⏰ {time}</span>}
              <span>
                👥 {localActivity.participantCount}/
                {localActivity.maxParticipants}
              </span>
            </div>
          </div>

          <Chip size="sm">{statusLabel}</Chip>
        </CardHeader>

        {actionEnabled && (
          <CardBody>
            <RehashButton
              text={
                isMember
                  ? "شما عضو این فعالیت هستید"
                  : isFull
                  ? "ظرفیت تکمیل شده"
                  : "پیوستن"
              }
              isLoading={isJoining}
              disabled={isMember || isFull}
              onClick={(e) => {
                e.stopPropagation();
                handleJoinClick();
              }}
            />
          </CardBody>
        )}
      </div>
    </Card>
  );
};

export default RehashEventCard;
