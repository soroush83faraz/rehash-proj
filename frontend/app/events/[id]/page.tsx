// src/app/events/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import EventDetailsCard, {
  type EventDetailsCardProps,
} from "@/components/ui/cards/EventDetailsCard";
import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";

import type { EventDetailsApi } from "@/lib/api/events";
import { mapEventApiToDetailsProps } from "@/lib/mappers/eventMappers";

export default function EventDetailsPage() {
  const params = useParams<{ id: string }>();
  const rawId = params?.id;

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
    if (!id) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        setDetails(null);

        const res = await apiFetch(`/events/${id}`);

        if (!res.ok) {
          if (res.status === 404) {
            if (!cancelled) setError("این فعالیت یافت نشد.");
          } else if (res.status === 401) {
            if (!cancelled)
              setError("برای مشاهده جزئیات این فعالیت باید وارد شوید.");
          } else {
            if (!cancelled) setError("خطایی در دریافت اطلاعات فعالیت رخ داد.");
          }
          return;
        }

        const data = (await res.json()) as EventDetailsApi;
        // console.log(data)
        // ✅ single source of truth
        const mapped = mapEventApiToDetailsProps(data);

        if (!cancelled) setDetails(mapped);
      } catch {
        if (!cancelled) setError("ارتباط با سرور برقرار نشد.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!id) {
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

  if (!details) return null;

  return (
    <div className="h-screen w-screen bg-white">
      <EventDetailsCard {...details} />
    </div>
  );
}
