"use client";

import Link from "next/link";
import { useState } from "react";
import { Drawer, DrawerContent } from "@heroui/react";
import RehashButton from "../buttons/RehashButton";
import { showRehashToast } from "../feedback/rehashToast";
import RehashText from "../typography/RehashText";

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
      const res = await fetch(`/api/activities/${id}/join`, {
        method: "POST",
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
        message: "خطایی رخ داد. لطفاً بعداً دوباره تلاش کنید.",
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
    <Drawer
      isOpen={isOpen}
      placement="bottom" // 👈 opens from bottom
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent
        className="
          rounded-t-2xl
          p-4
          max-h-[75vh]
          overflow-y-auto
        "
      >
        {/* drag handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-300" />

        {/* --- the "card" content itself --- */}
        <div className="w-full">
          <Link
            href={`/activities/${id}`}
            className="mb-2 block text-base font-semibold text-gray-900 hover:underline"
          >
            {title}
          </Link>

          <div className="mb-3 text-xs text-gray-600 space-y-1">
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
      </DrawerContent>
    </Drawer>
  );
}
