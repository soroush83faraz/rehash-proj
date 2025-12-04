"use client";

import Link from "next/link";
import { useState } from "react";

import RehashButton from "../buttons/RehashButton";
import { showRehashToast } from "../feedback/rehashToast";
import RehashText from "../typography/RehashText";
import RehashBottomSheet from "../drawer/RehashBottomSheet";
import { apiFetch } from "@/lib/api";

type EventBottomSheetProps = {
  isOpen: boolean;
  onClose: () => void;

  id: string;
  title: string;
  location?: string;
  startTime?: string;
  capacity?: number;
  participantsCount?: number;
  initialIsJoined?: boolean;
};

export default function EventBottomSheet({
  isOpen,
  onClose,
  id,
  title,
  location,
  startTime,
  capacity,
  participantsCount,
  initialIsJoined = false,
}: EventBottomSheetProps) {
  const [isJoined, setIsJoined] = useState(initialIsJoined);
  const [isLoading, setIsLoading] = useState(false);

  const isFull =
    typeof capacity === "number" &&
    typeof participantsCount === "number" &&
    participantsCount >= capacity;

  async function handleJoinClick() {
    if (isJoined || isLoading) return;

    if (isFull) {
      showRehashToast({
        message: "ظرفیت این فعالیت تکمیل شده است.",
        type: "warning",
      });
      return;
    }

    setIsLoading(true);

    try {
      const res = await apiFetch(`/events/${id}/join`, {
        method: "POST",
        body: JSON.stringify({}), // if your API expects a body, otherwise you can omit body
      });

      if (res.ok) {
        setIsJoined(true);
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
      setIsLoading(false);
    }
  }

  return (
    <RehashBottomSheet isOpen={isOpen} onClose={onClose}>
      <div className="w-full">
        {/* title – only text is clickable */}
        <div className="mb-2">
          <Link
            href={`/events/${id}`}
            className="text-base font-semibold text-gray-900 hover:underline inline"
          >
            {title}
          </Link>
        </div>

        <div className="mb-3 space-y-1 text-xs text-gray-600">
          {location && <RehashText>مکان: {location}</RehashText>}
          {startTime && <RehashText>زمان: {startTime}</RehashText>}
          {typeof capacity === "number" &&
            typeof participantsCount === "number" && (
              <RehashText>
                ظرفیت: {participantsCount} از {capacity}
              </RehashText>
            )}
        </div>

        <RehashButton
          text={isJoined ? "شما عضو هستید" : "پیوستن"}
          customColor={isJoined ? "white" : "green"}
          isBordered={isJoined}
          customSize="medium"
          isFullWidth
          isLoading={isLoading}
          disabled={isJoined}
          onClick={handleJoinClick}
        />
      </div>
    </RehashBottomSheet>
  );
}
