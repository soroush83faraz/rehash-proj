"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Crown } from "lucide-react";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { useAuthStore } from "@/store/auth";
import { apiFetch } from "@/lib/api";

import type { Event, ActivityCategory } from "@/types/event";
import { gregorianToJalali } from "@/app/utils/date";

// =======================
// Helpers
// =======================

function getCategoryLabel(category: ActivityCategory) {
  switch (category) {
    case "SPORTS":
      return "ورزشی";
    case "FUN":
      return "تفریحی";
    case "INTELLECTUAL":
      return "فکری";
  }
}

// token-based chip tint per category
function getCategoryChip(category: ActivityCategory) {
  switch (category) {
    case "SPORTS":
      return "bg-success/12 text-success";
    case "FUN":
      return "bg-warning/15 text-warning";
    case "INTELLECTUAL":
      return "bg-info/12 text-info";
  }
}

function formatDistance(distance?: number) {
  if (distance == null || !Number.isFinite(distance)) return null;
  if (distance < 1000) return `${Math.round(distance)} متر`;
  if (distance < 10000) return `${(distance / 1000).toFixed(1)} کیلومتر`;
  return `${Math.round(distance / 1000)} کیلومتر`;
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
      showRehashToast({ message: "خطا در پیوستن به فعالیت", type: "error" });
    } finally {
      setIsLoadingAction(false);
    }
  };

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
      showRehashToast({ message: "از رویداد خارج شدید.", type: "success" });
    } catch {
      showRehashToast({ message: "خطا در ترک رویداد", type: "error" });
    } finally {
      setIsLoadingAction(false);
    }
  };

  const category = localActivity.category ?? "FUN";
  const distanceLabel = formatDistance(localActivity.location?.distance);
  const metaParts = [
    distanceLabel,
    date ? gregorianToJalali(date) : null,
    time || null,
  ].filter(Boolean);

  const actionEnabled =
    showActionButton ?? localActivity.showActionButton ?? true;
  const canLeave = isMember && !localActivity.isHost;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpenDetails}
      className={`group w-full rounded-[20px] bg-surface p-3 flex items-center gap-3
        border transition-all duration-300 cursor-pointer
        shadow-[0_6px_18px_rgba(8,17,40,0.05)]
        hover:shadow-[0_12px_30px_rgba(8,17,40,0.10)] hover:-translate-y-0.5
        ${isActive ? "border-accent" : "border-line"}`}
    >
      {/* Avatar */}
      <div className="shrink-0 w-[54px] h-[54px] rounded-2xl bg-navy-900 flex items-center justify-center">
        <ActivityIcon
          type={localActivity.activity?.id as never}
          className="w-6 h-6 text-gold-500"
        />
      </div>

      {/* Middle */}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5 text-right">
        <span className="font-semibold text-[15px] text-content truncate">
          {localActivity.name}
        </span>

        {metaParts.length > 0 && (
          <span className="text-xs text-content-muted truncate">
            {metaParts.join(" • ")}
          </span>
        )}

        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-[10px] text-[11px] font-semibold ${getCategoryChip(
              category,
            )}`}
          >
            {localActivity.activity?.name?.trim() || getCategoryLabel(category)}
          </span>

          <span className="flex items-center gap-1.5 text-xs text-content-muted">
            <span className="font-medium text-content">
              {localActivity.participantCount}/{localActivity.maxParticipants}
            </span>
            <Users className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Action */}
      {actionEnabled && (
        <div className="shrink-0">
          {isMember ? (
            localActivity.isHost ? (
              <span className="flex items-center gap-1 px-3 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold">
                <Crown className="w-4 h-4" />
                میزبان
              </span>
            ) : canLeave ? (
              <button
                type="button"
                disabled={isLoadingAction}
                onClick={(e) => {
                  e.stopPropagation();
                  handleLeave();
                }}
                className="px-4 py-2.5 rounded-xl border border-danger/40 text-danger text-sm font-semibold bg-transparent disabled:opacity-50 hover:bg-danger/10 transition"
              >
                ترک
              </button>
            ) : null
          ) : (
            <button
              type="button"
              disabled={isFull || isLoadingAction}
              onClick={(e) => {
                e.stopPropagation();
                handleJoin();
              }}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-60
                ${
                  isFull
                    ? "bg-content/10 text-content-muted"
                    : "bg-accent text-on-accent shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105 active:scale-95"
                }`}
            >
              {isFull ? "تکمیل" : isLoadingAction ? "..." : "پیوستن"}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default RehashEventCard;
