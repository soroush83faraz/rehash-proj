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
  const [isLoadingAction, setIsLoadingAction] = useState(false);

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

  const handleJoin = async () => {
    if (isMember || isLoadingAction) return;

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
      setIsLoadingAction(true);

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
      setIsLoadingAction(false);
    }
  };

  // ✅ Leave (not allowed for host)
  const handleLeave = async () => {
    if (!isMember || isLoadingAction) return;

    if (!accessToken) {
      showRehashToast({
        message: "برای ترک رویداد باید وارد شوید.",
        type: "warning",
      });
      return;
    }

    try {
      setIsLoadingAction(true);

      // ✅ adjust endpoint here if your backend differs
      const res = await apiFetch(`/events/${localActivity.id}/leave`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      if (!res.ok) throw new Error();

      setIsMember(false);
      setLocalActivity((prev) => ({
        ...prev,
        participantCount: Math.max(0, prev.participantCount - 1),
      }));

      showRehashToast({
        message: "از رویداد خارج شدید.",
        type: "success",
      });
    } catch {
      showRehashToast({
        message: "خطا در ترک رویداد",
        type: "error",
      });
    } finally {
      setIsLoadingAction(false);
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

  const canLeave = isMember && !localActivity.isHost;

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
          <CardBody className="space-y-2">
            {/* ✅ Join button only when not member */}
            {!isMember && (
              <RehashButton
                text={isFull ? "ظرفیت تکمیل شده" : "پیوستن"}
                isLoading={isLoadingAction}
                disabled={isFull}
                onClick={(e) => {
                  e.stopPropagation();
                  handleJoin();
                }}
              />
            )}

            {/* ✅ Leave button: white background + red label, NOT for host */}
            {canLeave && (
              <button
                type="button"
                disabled={isLoadingAction}
                onClick={(e) => {
                  e.stopPropagation();
                  handleLeave();
                }}
                className="w-full rounded-full border border-red-300 bg-white py-3 text-sm font-semibold text-red-600 disabled:opacity-50"
              >
                ترک رویداد
              </button>
            )}
          </CardBody>
        )}
      </div>
    </Card>
  );
};

export default RehashEventCard;
