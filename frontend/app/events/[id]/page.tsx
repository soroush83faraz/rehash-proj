// src/app/events/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Spinner } from "@heroui/react";

import EventDetailsCard, {
  type EventDetailsCardProps,
} from "@/components/ui/cards/EventDetailsCard";
import { apiFetch } from "@/lib/api";
import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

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

  if (!id || loading) {
    return (
      <div className="flex h-full min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas">
        <Spinner className="text-gold-500" size="lg" />
        <RehashText className="text-sm text-content-muted">
          در حال بارگذاری جزئیات فعالیت...
        </RehashText>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="flex h-full min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
        <RehashText className="text-sm text-content-muted">
          {error ?? "خطا در دریافت اطلاعات فعالیت."}
        </RehashText>
        <RehashBackLink href="/map" label="بازگشت به نقشه" />
      </div>
    );
  }

  return (
    <div
      className="relative w-full bg-canvas md:pr-60"
      style={{ height: "calc(100dvh - var(--nav-h))" }}
    >
      {/* Desktop: center the detail in a comfortable reading column instead of
          stretching hero/body/CTA across the whole viewport. */}
      <div className="mx-auto h-full max-w-2xl">
        <EventDetailsCard {...details} />
      </div>
    </div>
  );
}
