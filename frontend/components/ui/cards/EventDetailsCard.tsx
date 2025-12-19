// src/components/ui/cards/EventDetailsCard.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar, Button } from "@heroui/react";
import { X } from "lucide-react";

import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import { apiFetch } from "@/lib/api";

export type MemberRole = "HOST" | "PARTICIPANT" | "REMOVED";

export type Member = {
  /** EventMember row id (what /remove and /allow expect) */
  memberId: string;
  /** User id for linking to profile */
  userId: string;
  name: string;
  avatarUrl?: string;
  role?: MemberRole;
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

  /** active members only */
  members: Member[];

  /** removed members list (role=REMOVED) */
  removedMembers?: Member[];

  initialIsMember: boolean;

  errorMessage?: string;
  isHost?: boolean;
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
  removedMembers = [],
  initialIsMember,
  errorMessage,
  isHost = false,
  onClose,
}: EventDetailsCardProps) {
  const [isMember, setIsMember] = useState(initialIsMember);
  const [isJoining, setIsJoining] = useState(false);

  // ✅ local members state (active + removed)
  const [localMembers, setLocalMembers] = useState<Member[]>(members);
  const [localRemovedMembers, setLocalRemovedMembers] =
    useState<Member[]>(removedMembers);

  const [localMembersCount, setLocalMembersCount] =
    useState<number>(membersCount);

  // UI toggles
  const [removeMode, setRemoveMode] = useState(false);
  const [removedListOpen, setRemovedListOpen] = useState(false);

  // loading states for actions
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [allowingMemberId, setAllowingMemberId] = useState<string | null>(null);

  // keep local state in sync ONLY when the event changes
  useEffect(() => {
    setLocalMembers(members);
    setLocalRemovedMembers(removedMembers);
    setLocalMembersCount(membersCount);
    setIsMember(initialIsMember);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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
        body: JSON.stringify({}),
      });

      if (res.ok) {
        setIsMember(true);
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
    } catch {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setIsJoining(false);
    }
  }

  // ✅ PATCH /events/:id/remove  { memberId: EventMember.id }
  async function handleRemoveMember(memberId: string) {
    if (!isHost) return;

    try {
      setRemovingMemberId(memberId);

      const res = await apiFetch(`/events/${id}/remove`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });
      console.log(memberId);
      if (!res.ok) {
        const text = await res.text();
        console.error("remove failed:", res.status, text);
        showRehashToast({
          message: "حذف کاربر از رویداد با خطا مواجه شد.",
          type: "error",
        });
        return;
      }

      // move member from active -> removed (soft remove)
      const removed = localMembers.find((m) => m.memberId === memberId);
      setLocalMembers((prev) => prev.filter((m) => m.memberId !== memberId));
      if (removed) {
        setLocalRemovedMembers((prev) => [
          { ...removed, role: "REMOVED" },
          ...prev,
        ]);
      }

      setLocalMembersCount((prev) => Math.max(0, prev - 1));

      showRehashToast({
        message: "کاربر با موفقیت حذف شد",
        type: "success",
      });
    } catch {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setRemovingMemberId(null);
    }
  }

  // ✅ PATCH /events/:id/allow  { memberId: EventMember.id }
  async function handleAllowRejoin(memberId: string) {
    if (!isHost) return;

    try {
      setAllowingMemberId(memberId);

      const res = await apiFetch(`/events/${id}/allow`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("allow failed:", res.status, text);
        showRehashToast({
          message: "خارج کردن کاربر از لیست حذف‌شده‌ها با خطا مواجه شد.",
          type: "error",
        });
        return;
      }

      // remove from removed list; user can now join normally again
      setLocalRemovedMembers((prev) =>
        prev.filter((m) => m.memberId !== memberId)
      );

      showRehashToast({
        message: "کاربر می‌تواند دوباره به رویداد بپیوندد.",
        type: "success",
      });
    } catch {
      showRehashToast({
        message: "ارتباط با سرور برقرار نشد.",
        type: "error",
      });
    } finally {
      setAllowingMemberId(null);
    }
  }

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

  return (
    <div className="h-full w-full bg-white flex flex-col">
      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-4">
        {onClose && (
          <div className="mb-2">
            <RehashBackButton onClick={onClose} />
          </div>
        )}

        <RehashTitle className="mb-2 text-lg font-bold text-gray-900">
          {name}
        </RehashTitle>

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

            {/* ✅ host-only toggle remove-mode */}
            {isHost && (
              <Button
                size="sm"
                variant={removeMode ? "solid" : "bordered"}
                color={removeMode ? "danger" : "default"}
                className="text-xs"
                onPress={() => setRemoveMode((v) => !v)}
              >
                {removeMode ? "پایان حذف اعضا" : "حذف اعضا"}
              </Button>
            )}
          </div>

          {localMembers.length === 0 ? (
            <RehashText className="text-xs text-gray-500">
              هنوز عضوی ثبت نشده است.
            </RehashText>
          ) : (
            <div className="flex gap-3 overflow-x-auto py-1">
              {localMembers.map((member) => {
                const isHostMember = member.role === "HOST";
                return (
                  <div
                    key={member.memberId}
                    className="flex flex-col items-center text-center text-[10px] text-gray-700 relative"
                  >
                    <Link
                      href={`/users/${member.userId}`}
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

                    {/* ✅ X icon appears only in removeMode and not for host-self */}
                    {isHost && removeMode && !isHostMember && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.memberId)}
                        disabled={removingMemberId === member.memberId}
                        className="absolute -top-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow disabled:opacity-50"
                        aria-label="حذف عضو"
                        title="حذف عضو"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ✅ button below users: removed members management */}
          {isHost && (
            <div className="mt-3">
              <Button
                size="sm"
                variant="bordered"
                className="w-full text-xs"
                onPress={() => setRemovedListOpen((v) => !v)}
              >
                مدیریت اعضا حذف شده
              </Button>

              {removedListOpen && (
                <div className="mt-2 rounded-xl border border-gray-200 bg-white p-3">
                  <RehashText className="mb-2 text-xs font-semibold text-gray-800">
                    اعضای حذف‌شده ({localRemovedMembers.length})
                  </RehashText>

                  {localRemovedMembers.length === 0 ? (
                    <RehashText className="text-xs text-gray-500">
                      کسی در لیست حذف‌شده‌ها نیست.
                    </RehashText>
                  ) : (
                    <div className="space-y-2">
                      {localRemovedMembers.map((m) => (
                        <div
                          key={m.memberId}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              src={m.avatarUrl}
                              name={m.name}
                              className="h-8 w-8 text-[10px]"
                              radius="full"
                            />
                            <Link
                              href={`/users/${m.userId}`}
                              className="min-w-0"
                            >
                              <RehashText className="text-xs text-gray-800 truncate max-w-[180px]">
                                {m.name}
                              </RehashText>
                            </Link>
                          </div>

                          <Button
                            size="sm"
                            color="success"
                            variant="flat"
                            className="text-xs shrink-0"
                            isDisabled={allowingMemberId === m.memberId}
                            onPress={() => handleAllowRejoin(m.memberId)}
                          >
                            اجازه عضویت دوباره
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* fixed bottom bar */}
      <div className="px-4 pb-4 pt-2 bg-white border-t border-gray-100">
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
