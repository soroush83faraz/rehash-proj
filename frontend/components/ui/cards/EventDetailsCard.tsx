// src/components/ui/cards/EventDetailsCard.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@heroui/react";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import { apiFetch } from "@/lib/api";

export type Member = {
  id: string;
  name: string;
  avatarUrl?: string;
};

export type EventDetailsCardProps = {
  id: string;
  name: string;
  description: string;
  activityType: string;
  startDateTime: string;
  capacity: number;
  membersCount: number;
  locationName: string;
  latitude?: number;
  longitude?: number;
  members: Member[];
  initialIsMember: boolean;

  /** shown if fetch failed etc. */
  errorMessage?: string;

  /** whether the current user is the host of this event */
  isHost?: boolean;

  /** optional close handler – e.g. from a bottom sheet or overlay */
  onClose?: () => void;
};

export default function EventDetailsCard({
  id,
  name,
  description,
  activityType,
  startDateTime,
  capacity,
  membersCount,
  locationName,
  latitude,
  longitude,
  members,
  initialIsMember,
  errorMessage,
  isHost = false,
  onClose,
}: EventDetailsCardProps) {
  const [isMember, setIsMember] = useState(initialIsMember);
  const [isJoining, setIsJoining] = useState(false);

  // local state for members so we can update UI when we remove someone
  const [localMembers, setLocalMembers] = useState<Member[]>(members);
  const [localMembersCount, setLocalMembersCount] =
    useState<number>(membersCount);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  // keep local state in sync if props change
  useEffect(() => {
    setLocalMembers(members);
    setLocalMembersCount(membersCount);
  }, [members, membersCount]);

  const isFull = useMemo(
    () => capacity > 0 && localMembersCount >= capacity,
    [capacity, localMembersCount]
  );

  const mapsUrl = useMemo(() => {
    if (latitude != null && longitude != null) {
      return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      locationName
    )}`;
  }, [latitude, longitude, locationName]);

  function openInGoogleMaps() {
    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  }

  async function handleJoinClick() {
    if (isMember || isJoining) return;

    if (isFull) {
      showRehashToast({
        message: "ظرفیت این فعالیت تکمیل شده است.",
        type: "warning",
      });
      return;
    }

    try {
      setIsJoining(true);

      const res = await apiFetch(`/events/${id}/join`, {
        method: "POST",
        body: JSON.stringify({}), // or omit if backend doesn't need body
      });

      if (res.ok) {
        setIsMember(true);
        // increase count in UI as well
        setLocalMembersCount((prev) => prev + 1);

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
        message: "خطایی در پیوستن به فعالیت رخ داد.",
        type: "error",
      });
    } catch (error) {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!isHost) return;

    try {
      setRemovingMemberId(memberId);

      // ⚠️ Adjust this URL/method to match your actual backend spec
      const res = await apiFetch(`/events/${id}/members/${memberId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setLocalMembers((prev) => prev.filter((m) => m.id !== memberId));
        setLocalMembersCount((prev) => Math.max(0, prev - 1));

        showRehashToast({
          message: "کاربر از رویداد حذف شد.",
          type: "success",
        });
      } else {
        showRehashToast({
          message: "حذف کاربر از رویداد با خطا مواجه شد.",
          type: "error",
        });
      }
    } catch (error) {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setRemovingMemberId(null);
    }
  }

  // ---------- error state ----------
  if (errorMessage) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <div className="max-w-md rounded-2xl bg-white p-4 shadow-md">
          <RehashText className="text-center text-sm font-medium text-red-600">
            {errorMessage}
          </RehashText>
        </div>
      </div>
    );
  }

  // ---------- main full-screen card ----------
  return (
    <div
      className="
        h-full
        w-full
        bg-white
        flex
        flex-col
      "
    >
      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-4">
        {/* back button (optional) */}
        {onClose && (
          <div className="mb-2">
            <RehashBackButton onClick={onClose} />
          </div>
        )}

        {/* نام فعالیت */}
        <RehashTitle className="mb-2 text-lg font-bold text-gray-900">
          {name}
        </RehashTitle>

        {/* نوع + زمان + ظرفیت + مکان */}
        <div className="mb-4 space-y-1 text-xs text-gray-600">
          <RehashText>
            <span className="font-semibold">نوع فعالیت: </span>
            {activityType}
          </RehashText>
          <RehashText>
            <span className="font-semibold">زمان شروع: </span>
            {startDateTime}
          </RehashText>
          <RehashText>
            <span className="font-semibold">ظرفیت: </span>
            {localMembersCount} / {capacity}
          </RehashText>
          <RehashText>
            <span className="font-semibold">مکان: </span>
            {locationName}
          </RehashText>
        </div>

        {/* توضیحات */}
        {description && (
          <div className="mb-4 rounded-xl bg-gray-50 p-3">
            <RehashText className="text-xs leading-relaxed text-gray-800">
              {description}
            </RehashText>
          </div>
        )}

        {/* mini-map */}
        <div className="mb-4">
          <button
            type="button"
            onClick={openInGoogleMaps}
            className="block w-full overflow-hidden rounded-xl border border-gray-200"
          >
            <div className="relative h-40 w-full">
              <iframe
                title="activity-location-map"
                src={`https://www.google.com/maps?q=${encodeURIComponent(
                  latitude != null && longitude != null
                    ? `${latitude},${longitude}`
                    : locationName
                )}&z=15&output=embed`}
                className="h-full w-full"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              <div className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium text-gray-700">
                مشاهده در Google Maps
              </div>
            </div>
          </button>
        </div>

        {/* اعضا */}
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <RehashText className="text-sm font-semibold text-gray-900">
              اعضا ({localMembersCount})
            </RehashText>
          </div>

          {localMembers.length === 0 ? (
            <RehashText className="text-xs text-gray-500">
              هنوز عضوی ثبت نشده است.
            </RehashText>
          ) : (
            <div className="flex gap-3 overflow-x-auto py-1">
              {localMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col items-center text-center text-[10px] text-gray-700 relative"
                >
                  <Link
                    href={`/users/${member.id}`}
                    className="flex flex-col items-center"
                  >
                    <Avatar
                      src={member.avatarUrl}
                      name={member.name}
                      className="mb-1 h-10 w-10 text-[10px]"
                      radius="full"
                    />
                    <RehashText className="max-w-[64px] truncate">
                      {member.name}
                    </RehashText>
                  </Link>

                  {/* host-only remove button */}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member.id)}
                      disabled={removingMemberId === member.id}
                      className="mt-1 text-[10px] text-red-500 hover:text-red-600 disabled:opacity-50"
                    >
                      حذف
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* fixed bottom bar */}
      <div
        className="
          px-4
          pb-4
          pt-2
          bg-white
          border-t
          border-gray-100
        "
      >
        {isMember ? (
          <Link href={`/events/${id}/chat`} className="block">
            <RehashButton
              text="ورود به چت"
              customColor="green"
              customSize="medium"
              isFullWidth
            />
          </Link>
        ) : (
          <RehashButton
            text={isFull ? "ظرفیت تکمیل شده" : "پیوستن"}
            customColor="green"
            customSize="medium"
            isFullWidth
            disabled={isFull}
            isLoading={isJoining}
            onClick={handleJoinClick}
          />
        )}
      </div>
    </div>
  );
}
