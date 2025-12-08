// src/components/ui/cards/EventBottomSheet.tsx
"use client";

import { useState } from "react";

import RehashButton from "../buttons/RehashButton";
import { showRehashToast } from "../feedback/rehashToast";
import RehashText from "../typography/RehashText";
import RehashBottomSheet from "../drawer/RehashBottomSheet";
import { apiFetch } from "@/lib/api";

import EventDetailsCard, {
  type EventDetailsCardProps,
} from "@/components/ui/cards/EventDetailsCard";
import { mapEventApiToDetailsProps } from "@/lib/mappers/eventMappers";
import type { EventDetailsApi } from "@/lib/api/events";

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

  // details-mode state
  const [showDetails, setShowDetails] = useState(false);
  const [details, setDetails] = useState<EventDetailsCardProps | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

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
        body: JSON.stringify({}), // or omit if not needed
      });

      if (res.ok) {
        setIsJoined(true);
        showRehashToast({
          message: "با موفقیت به فعالیت پیوستید.",
          type: "success",
        });

        // اگر جزئیات را قبلاً لود کرده‌ایم، state کارت را هم به‌روز کنیم
        if (details) {
          setDetails({
            ...details,
            initialIsMember: true,
          });
        }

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

  async function handleTitleClick() {
    if (detailsLoading) return;

    setShowDetails(true);
    setDetailsError(null);
    setDetailsLoading(true);

    try {
      const res = await apiFetch(`/events/${id}`);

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

      // اگر از قبل joined شده‌ایم، مطمئن شویم کارت هم از همان ابتدا عضو بودن را بداند
      mapped = {
        ...mapped,
        initialIsMember: isJoined || mapped.initialIsMember,
      };

      setDetails(mapped);
      setShowDetails(true);
    } catch (err) {
      setDetailsError("ارتباط با سرور برقرار نشد.");
    } finally {
      setDetailsLoading(false);
    }
  }

  const handleCloseSheet = () => {
    // reset details state when closing
    setShowDetails(false);
    setDetails(null);
    setDetailsError(null);
    setDetailsLoading(false);
    onClose();
  };

  return (
    <RehashBottomSheet isOpen={isOpen} onClose={handleCloseSheet}>
      {/* اگر کاربر وارد جزئیات شده باشد، همان را نشان بده */}
      {showDetails ? (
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
            <EventDetailsCard {...details} />
          )}
        </div>
      ) : (
        // حالت خلاصه (کارت کوچک + دکمه پیوستن)
        <div className="w-full">
          {/* title – now a button that switches into details mode */}
          <button
            type="button"
            onClick={handleTitleClick}
            className="inline-block text-base font-semibold text-gray-900 hover:underline"
          >
            {title}
          </button>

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
      )}
    </RehashBottomSheet>
  );
}
