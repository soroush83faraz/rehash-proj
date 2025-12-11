// src/app/events/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import EventDetailsCard, {
  type EventDetailsCardProps,
  type Member,
} from "@/components/ui/cards/EventDetailsCard";
import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";

// If you have a strong backend type, use that instead of any
type EventDetailsApi = any;

export default function EventDetailsPage() {
  // ✅ New way: useParams in client components
  const params = useParams<{ id: string }>();
  const rawId = params?.id;

  // handle possible array case: ["123"] etc.
  const id =
    typeof rawId === "string"
      ? rawId
      : Array.isArray(rawId)
      ? rawId[0]
      : undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<EventDetailsCardProps | null>(null);

  useEffect(() => {
    if (!id) return; // wait until params are ready

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const res = await apiFetch(`/events/${id}`);

        if (!res.ok) {
          if (res.status === 404) {
            if (!cancelled) {
              setError("این فعالیت یافت نشد.");
            }
          } else if (res.status === 401) {
            if (!cancelled) {
              setError("برای مشاهده جزئیات این فعالیت باید وارد شوید.");
            }
          } else {
            if (!cancelled) {
              setError("خطایی در دریافت اطلاعات فعالیت رخ داد.");
            }
          }
          return;
        }

        const data = (await res.json()) as EventDetailsApi;
        const mapped = mapEventApiToDetailsPropsSafe(data);

        if (!cancelled) {
          setDetails(mapped);
        }
      } catch (e) {
        if (!cancelled) {
          setError("ارتباط با سرور برقرار نشد.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!id) {
    // params not resolved yet
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <RehashText className="text-sm text-gray-500">
          در حال آماده‌سازی صفحه...
        </RehashText>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <RehashText className="text-sm text-gray-500">
          در حال بارگذاری جزئیات فعالیت...
        </RehashText>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <RehashText className="text-sm text-red-600 text-center">
          {error}
        </RehashText>
      </div>
    );
  }

  if (!details) {
    return null;
  }

  return (
    <div className="h-screen w-screen bg-white">
      <EventDetailsCard {...details} />
    </div>
  );
}

/**
 * SAFE mapper from backend event → EventDetailsCardProps
 * (adapt field names to your actual API)
 */
function mapEventApiToDetailsPropsSafe(
  data: EventDetailsApi
): EventDetailsCardProps {
  const location = data.location ?? {};

  const members: Member[] = (data.members ?? []).map((m: any): Member => {
    const user = m.user ?? {};
    const profile = user.profile ?? {};

    const firstName = profile.firstName ?? "";
    const lastName = profile.lastName ?? "";

    const fullNameRaw = `${firstName} ${lastName}`.trim();
    const fullName = fullNameRaw || user.username || "کاربر";

    return {
      id: user.id ?? m.id ?? "",
      name: fullName,
      avatarUrl: profile.avatarUrl ?? user.avatarUrl ?? undefined,
    };
  });

  return {
    id: data.id,
    name: data.name ?? data.title ?? "",
    description: data.description ?? "",
    activityType: data.activityType ?? data.type ?? "",
    startDateTime:
      data.startDateTime ?? data.start_date_time ?? data.start_time ?? "",
    capacity: data.capacity ?? data.maxParticipants ?? members.length ?? 0,
    membersCount:
      data.membersCount ?? data.members_count ?? data.members?.length ?? 0,
    locationName: location.name ?? data.locationName ?? "",
    latitude: location.latitude ?? data.latitude ?? undefined,
    longitude: location.longitude ?? data.longitude ?? undefined,
    members,
    initialIsMember: !!(
      data.isMember ??
      data.is_member ??
      data.currentUserIsMember
    ),
    isHost: !!(data.is_host ?? data.isHost ?? data.currentUserIsHost),
  };
}
