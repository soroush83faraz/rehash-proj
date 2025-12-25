// src/components/ui/cards/EventDetailsCard.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar, Button, Chip } from "@heroui/react";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";

import RehashButton from "@/components/ui/buttons/RehashButton";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import RehashText from "@/components/ui/typography/RehashText";
import RehashTitle from "@/components/ui/typography/RehashTitle";
import { apiFetch } from "@/lib/api";
import { ActivityIcon } from "../icons/Icons";
import { ActivityId } from "@/data/activities";
import { EventActivityApi } from "@/lib/api/events";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";

export type MemberRole = "HOST" | "PARTICIPANT" | "REMOVED";

export type Member = {
  memberId: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  role?: MemberRole;
};

export type EventDetailsCardProps = {
  id: ActivityId;
  name: string;
  description: string;
  activity: EventActivityApi;

  /** Persian formatted string for UI */
  startDateTime: string;

  /** ✅ ISO string from backend for time comparisons (recommended) */
  startTimeIso?: string;

  capacity: number;
  membersCount: number;
  locationName: string;
  latitude?: number;
  longitude?: number;

  members: Member[];
  removedMembers?: Member[];

  initialIsMember: boolean;

  errorMessage?: string;
  isHost?: boolean;
};

export default function EventDetailsCard({
  id,
  name,
  description,
  activity,
  startDateTime,
  startTimeIso,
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
}: EventDetailsCardProps) {
  const router = useRouter();

  const [isMember, setIsMember] = useState(initialIsMember);
  const [isJoining, setIsJoining] = useState(false);

  const [localMembers, setLocalMembers] = useState<Member[]>(members);
  const [localRemovedMembers, setLocalRemovedMembers] =
    useState<Member[]>(removedMembers);
  const [localMembersCount, setLocalMembersCount] =
    useState<number>(membersCount);

  const [removeMode, setRemoveMode] = useState(false);
  const [removedListOpen, setRemovedListOpen] = useState(false);

  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [allowingMemberId, setAllowingMemberId] = useState<string | null>(null);

  // ✅ Confirmation bottom sheet for delete
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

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

  // ✅ Host can delete only before start
  const canHostDeleteBeforeStart = useMemo(() => {
    if (!isHost) return false;

    // Prefer ISO; fall back to parsing startDateTime only if ISO missing
    const raw = startTimeIso ?? startDateTime;
    if (!raw) return false;

    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return false; // safest: disable delete if uncertain
    return Date.now() < d.getTime();
  }, [isHost, startTimeIso, startDateTime]);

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
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleLeaveEvent() {
    if (!isMember || isHost || isJoining) return;

    try {
      setIsJoining(true);

      const res = await apiFetch(`/events/${id}/leave`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        showRehashToast({
          message: "خطایی در ترک رویداد رخ داد.",
          type: "error",
        });
        return;
      }

      setIsMember(false);
      setLocalMembersCount((prev) => Math.max(0, prev - 1));

      showRehashToast({ message: "از رویداد خارج شدید.", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  // 🔥 Called only after user confirms in the bottom sheet
  async function confirmDeleteEvent() {
    if (!isHost) return;

    if (!canHostDeleteBeforeStart) {
      showRehashToast({
        message: "فقط قبل از شروع رویداد می‌توانید آن را حذف کنید.",
        type: "warning",
      });
      return;
    }

    try {
      setIsJoining(true);

      const res = await apiFetch(`/events/${id}`, { method: "DELETE" });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        console.error("delete failed:", res.status, t);

        showRehashToast({
          message: "حذف رویداد با خطا مواجه شد.",
          type: "error",
        });
        return;
      }

      showRehashToast({ message: "رویداد حذف شد.", type: "success" });
      setDeleteSheetOpen(false);
      router.push("/map");
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!isHost) return;

    try {
      setRemovingMemberId(memberId);

      const res = await apiFetch(`/events/${id}/remove`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });

      if (!res.ok) {
        showRehashToast({
          message: "حذف کاربر از رویداد با خطا مواجه شد.",
          type: "error",
        });
        return;
      }

      const removed = localMembers.find((m) => m.memberId === memberId);
      setLocalMembers((prev) => prev.filter((m) => m.memberId !== memberId));
      if (removed) {
        setLocalRemovedMembers((prev) => [
          { ...removed, role: "REMOVED" },
          ...prev,
        ]);
      }
      setLocalMembersCount((prev) => Math.max(0, prev - 1));

      showRehashToast({ message: "کاربر با موفقیت حذف شد", type: "success" });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
    } finally {
      setRemovingMemberId(null);
    }
  }

  async function handleAllowRejoin(memberId: string) {
    if (!isHost) return;

    try {
      setAllowingMemberId(memberId);

      const res = await apiFetch(`/events/${id}/allow`, {
        method: "PATCH",
        body: JSON.stringify({ memberId }),
      });

      if (!res.ok) {
        showRehashToast({
          message: "خارج کردن کاربر از لیست حذف‌شده‌ها با خطا مواجه شد.",
          type: "error",
        });
        return;
      }

      setLocalRemovedMembers((prev) =>
        prev.filter((m) => m.memberId !== memberId)
      );

      showRehashToast({
        message: "کاربر می‌تواند دوباره به رویداد بپیوندد.",
        type: "success",
      });
    } catch {
      showRehashToast({ message: "ارتباط با سرور برقرار نشد.", type: "error" });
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

  const topStatusText =
    isMember && isHost
      ? "میزبان این فعالیت هستی"
      : isMember
      ? "شما عضو این فعالیت هستید"
      : "";

  return (
    <div
      className="h-full w-full bg-[#F6FBFB] flex flex-col overflow-x-hidden"
      dir="rtl"
    >
      {/* ✅ ONE top bar */}
      <div className="sticky top-0 z-20 bg-[#F6FBFB]">
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between gap-3">
            {/* Right: back */}
            <div className="shrink-0">
              <RehashBackLink href="/map" />
            </div>

            {/* Left: action */}
            <div className="shrink-0">
              {isMember && isHost && (
                <button
                  type="button"
                  onClick={() => setDeleteSheetOpen(true)}
                  disabled={isJoining || !canHostDeleteBeforeStart}
                  className="h-9 rounded-full border border-red-300 bg-white px-4 text-sm font-semibold text-red-600 disabled:opacity-50"
                  title={
                    canHostDeleteBeforeStart
                      ? "حذف رویداد"
                      : "فقط قبل از شروع رویداد"
                  }
                >
                  حذف رویداد
                </button>
              )}

              {isMember && !isHost && (
                <button
                  type="button"
                  onClick={handleLeaveEvent}
                  disabled={isJoining}
                  className="h-9 rounded-full border border-red-300 bg-white px-4 text-sm font-semibold text-red-600 disabled:opacity-50"
                >
                  ترک رویداد
                </button>
              )}
            </div>
          </div>

          {/* ✅ status chip */}
          {topStatusText && (
            <div className="mt-2 flex justify-end">
              <Chip
                radius="full"
                className="bg-[#DFF5EA] text-[#2F7021] border border-[#BFE9CF]"
              >
                <span className="text-xs font-semibold">{topStatusText}</span>
              </Chip>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 overflow-x-hidden">
        {/* Header card */}
        <div className="mt-3 rounded-[28px] bg-[#EAF7F6] p-4 shadow-sm border border-white/60">
          <div className="flex items-start gap-3">
            <div className="shrink-0">
              <div className="h-14 w-14 rounded-full bg-white/80 border border-[#BFE9CF] flex items-center justify-center">
                <ActivityIcon
                  type={activity.id}
                  className="w-5 h-5 text-sky-600"
                />
              </div>
            </div>

            <div className="min-w-0">
              <RehashTitle className="text-xl font-black text-[#0B2B2B] leading-snug">
                {name}
              </RehashTitle>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="rounded-full bg-[#DFF5EA] px-3 py-1 text-xs text-[#2F7021] border border-[#BFE9CF]">
                  {activity.name}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Info cards */}
        <div className="mt-4 space-y-3">
          <div className="rounded-[22px] bg-white p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#E8FAE2] flex items-center justify-center border border-[#CFF3C1]">
                <span className="text-lg">🕒</span>
              </div>

              <div className="min-w-0">
                <RehashText className="text-xs text-gray-500">
                  زمان شروع
                </RehashText>
                <RehashText className="mt-1 text-sm font-semibold text-gray-900">
                  {startDateTime}
                </RehashText>
              </div>
            </div>
          </div>

          <div className="rounded-[22px] bg-white p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#E8FAE2] flex items-center justify-center border border-[#CFF3C1]">
                <span className="text-lg">👥</span>
              </div>

              <div className="min-w-0">
                <RehashText className="text-xs text-gray-500">
                  ظرفیت و اعضا
                </RehashText>
                <RehashText className="mt-1 text-sm font-semibold text-gray-900">
                  ظرفیت: {capacity} نفر · اعضا: {localMembersCount} نفر
                </RehashText>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        {description && (
          <div className="mt-4 rounded-[22px] bg-white p-4 shadow-sm border border-gray-100">
            <RehashText className="text-sm font-semibold text-gray-900">
              توضیحات
            </RehashText>
            <RehashText className="mt-2 text-xs leading-relaxed text-gray-700">
              {description}
            </RehashText>
          </div>
        )}

        {/* Location */}
        <div className="mt-4 rounded-[22px] bg-white p-4 shadow-sm border border-gray-100">
          <RehashText className="text-sm font-semibold text-gray-900">
            مکان فعالیت
          </RehashText>

          <div className="mt-3">
            <button
              type="button"
              onClick={openInGoogleMaps}
              className="block w-full overflow-hidden rounded-[18px] border border-gray-200 bg-[#B8D7DE]"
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
              </div>
              <div className="py-2 text-center text-xs font-semibold text-[#2F7021]">
                نمایش در نقشه
              </div>
            </button>
          </div>
        </div>

        {/* Members */}
        <div className="mt-4 rounded-[22px] bg-white p-4 shadow-sm border border-gray-100 overflow-x-hidden">
          <div className="flex items-center justify-between gap-3">
            <RehashText className="text-sm font-semibold text-gray-900">
              اعضای فعالیت
            </RehashText>

            {isHost && (
              <Button
                size="sm"
                variant="bordered"
                color={removeMode ? "danger" : "default"}
                className={[
                  "text-xs rounded-full",
                  removeMode ? "border-red-300 text-red-600" : "",
                ].join(" ")}
                onPress={() => setRemoveMode((v) => !v)}
              >
                {removeMode ? "پایان حذف اعضا" : "حذف اعضا"}
              </Button>
            )}
          </div>

          <div className="mt-3">
            {localMembers.length === 0 ? (
              <RehashText className="text-xs text-gray-500">
                هنوز عضوی ثبت نشده است.
              </RehashText>
            ) : (
              <div className="rounded-[18px] bg-[#F3F4F6] p-3 space-y-2 overflow-x-hidden">
                {localMembers.map((member) => {
                  const isHostMember = member.role === "HOST";
                  return (
                    <div
                      key={member.memberId}
                      className="relative flex items-center justify-between gap-3 rounded-[14px] bg-white px-3 py-2 overflow-hidden"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          src={member.avatarUrl}
                          name={member.name}
                          className="h-10 w-10 text-[10px] bg-[#40CF11] text-white"
                          radius="full"
                        />
                        <Link
                          href={`/users/${member.userId}`}
                          className="min-w-0"
                        >
                          <RehashText className="text-sm text-gray-900 truncate max-w-[220px]">
                            {member.name}
                          </RehashText>
                        </Link>
                      </div>

                      {isHost && removeMode && !isHostMember && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.memberId)}
                          disabled={removingMemberId === member.memberId}
                          className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border border-red-300 bg-white text-red-600 shadow-sm disabled:opacity-50"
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
          </div>

          {isHost && (
            <div className="mt-3">
              <Button
                size="sm"
                variant="bordered"
                className="w-full text-xs rounded-full"
                onPress={() => setRemovedListOpen((v) => !v)}
              >
                مدیریت اعضا حذف شده
              </Button>

              {removedListOpen && (
                <div className="mt-3 rounded-[18px] border border-gray-200 bg-white p-3 overflow-x-hidden">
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
                          className="flex items-center justify-between gap-2 rounded-[14px] bg-gray-50 px-3 py-2"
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
                            className="text-xs shrink-0 rounded-full"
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

        <div className="h-24" />
      </div>

      {/* Bottom bar */}
      <div className="sticky bottom-0 bg-white border-t border-gray-100 px-4 pb-4 pt-3">
        <div className="space-y-2">
          {isMember && isHost && (
            <button
              type="button"
              className="w-full rounded-full border-2 border-[#40CF11] bg-white py-3 text-sm font-semibold text-[#2F7021]"
              onClick={() => {
                if (id) router.push(`/events/${id}/edit`);
              }}
            >
              ویرایش این فعالیت
            </button>
          )}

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

      {/* ✅ Delete confirmation bottom sheet */}
      <RehashBottomSheet
        isOpen={deleteSheetOpen}
        onClose={() => setDeleteSheetOpen(false)}
        contentClassName="bg-white"
      >
        <div className="space-y-3">
          <RehashTitle className="text-base font-black text-gray-900">
            حذف رویداد
          </RehashTitle>

          <RehashText className="text-xs text-gray-600 leading-relaxed">
            آیا مطمئن هستید که می‌خواهید این رویداد را حذف کنید؟ این عملیات قابل
            بازگشت نیست.
          </RehashText>

          {!canHostDeleteBeforeStart && (
            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3">
              <RehashText className="text-xs text-yellow-800">
                فقط قبل از شروع رویداد می‌توانید آن را حذف کنید.
              </RehashText>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-700"
              onClick={() => setDeleteSheetOpen(false)}
              disabled={isJoining}
            >
              انصراف
            </button>

            <button
              type="button"
              className="flex-1 rounded-full border border-red-300 bg-white py-3 text-sm font-semibold text-red-600 disabled:opacity-50"
              onClick={confirmDeleteEvent}
              disabled={isJoining || !canHostDeleteBeforeStart}
            >
              تایید حذف
            </button>
          </div>
        </div>
      </RehashBottomSheet>
    </div>
  );
}
