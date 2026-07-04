// app/events/[id]/edit/page.tsx — thin edit wrapper around the shared EventForm.
// Prefills from GET /events/:id, preserves the locationTouched guard + the picker
// round-trip, and PATCHes on submit. Same look as create (one EventForm).
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Spinner } from "@heroui/react";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { jalaliToGregorian } from "@/app/utils/date";
import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import type { EventDetailsApi } from "@/lib/api/events";

import { useActivitiesStore, ensureActivities } from "@/store/activities";
import { createEventDraftStore, type EventFormState } from "@/store/eventDraft";
import EventForm from "@/components/event-form/EventForm";
import { validateEventForm } from "@/components/event-form/validate";

// module-level → survives the location-picker round-trip
const useEditDraft = createEventDraftStore();

async function safeJson(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function parseBackendDate(input: string): Date | null {
  if (!input) return null;
  const isoLike = input.includes("T") ? input : input.replace(" ", "T");
  const normalized = isoLike.endsWith("Z") ? isoLike : `${isoLike}Z`; // backend stores UTC
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function backendToJalaliUiString(input: string): string {
  if (!input) return "";
  const d = parseBackendDate(input);
  if (!d) return input;
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} - ${get("hour")}:${get("minute")}`;
}

export default function EditEventPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const eventId =
    typeof rawId === "string" ? rawId : Array.isArray(rawId) ? rawId[0] : undefined;

  const searchParams = useSearchParams();
  const fromPicker = searchParams.get("fromPicker");
  const latQuery = searchParams.get("lat");
  const lngQuery = searchParams.get("lng");

  const form = useEditDraft((s) => s.form);
  const errors = useEditDraft((s) => s.errors);
  const setForm = useEditDraft((s) => s.setForm);
  const setErrors = useEditDraft((s) => s.setErrors);

  const [locationTouched, setLocationTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const byCategory = useActivitiesStore((s) => s.byCategory);
  const [activitiesLoading, setActivitiesLoading] = useState(!byCategory);
  const [activitiesReady, setActivitiesReady] = useState(!!byCategory);

  const loadActivities = useMemo(
    () => async (force = false) => {
      setActivitiesLoading(!useActivitiesStore.getState().byCategory);
      await ensureActivities(force);
      setActivitiesLoading(false);
      setActivitiesReady(true);
    },
    []
  );
  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  useEffect(() => {
    if (fromPicker) setLocationTouched(true);
  }, [fromPicker]);

  // location round-trip
  useEffect(() => {
    if (!fromPicker) return;
    const lat = Number(latQuery);
    const lng = Number(lngQuery);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setLocationTouched(true);
    setForm({ lat, lng });
    setErrors((e) => ({ ...e, location: undefined }));
  }, [fromPicker, latQuery, lngQuery, setForm, setErrors]);

  // load + prefill
  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;

    (async () => {
      try {
        setLoadingEvent(true);
        setEventError(null);
        const res = await apiFetch(`/events/${eventId}`);
        if (!res.ok) {
          const body = await safeJson(res);
          const code = body?.code;
          const msg =
            res.status === 404 || code === "EVENT_NOT_FOUND"
              ? "این فعالیت یافت نشد."
              : res.status === 401
                ? "برای ویرایش باید وارد شوید."
                : body?.message || "خطا در دریافت اطلاعات فعالیت";
          if (!cancelled) setEventError(msg);
          return;
        }
        const data = (await res.json()) as EventDetailsApi;

        const startD = parseBackendDate(data.startTime);
        const endD = data.endTime ? parseBackendDate(data.endTime) : null;
        // Derive the picker value from endTime − startTime. Fallback mirrors the
        // backend's 3h default for legacy rows with no explicit endTime.
        const durationMinutes =
          startD && endD
            ? Math.max(1, Math.round((endD.getTime() - startD.getTime()) / 60000))
            : 180;

        const patch: Partial<EventFormState> = {
          activityId: data.activity?.id ?? "",
          name: data.name ?? "",
          description: data.description ?? "",
          startTime: backendToJalaliUiString(data.startTime),
          durationMinutes,
          capacity: String(data.maxParticipants ?? ""),
        };
        // only seed location from backend if the user hasn't touched it / come from picker
        if (!fromPicker && !locationTouched) {
          patch.lat = data.location?.latitude ?? null;
          patch.lng = data.location?.longitude ?? null;
        }
        if (!cancelled) setForm(patch);
      } catch {
        if (!cancelled) setEventError("ارتباط با سرور برقرار نشد.");
      } finally {
        if (!cancelled) setLoadingEvent(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [eventId, setForm, fromPicker, locationTouched]);

  const pickerUrl = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set("to", `/events/${eventId}/edit`);
    if (form.lat != null && form.lng != null && Number.isFinite(form.lat) && Number.isFinite(form.lng)) {
      qs.set("lat", String(form.lat));
      qs.set("lng", String(form.lng));
    }
    return `/AddEvent/location-picker?${qs.toString()}`;
  }, [eventId, form.lat, form.lng]);

  const onChange = (patch: Partial<EventFormState>) => {
    if ("lat" in patch || "lng" in patch) setLocationTouched(true);
    setForm(patch);
    setErrors((e) => {
      const next = { ...e } as Record<string, string | undefined>;
      Object.keys(patch).forEach((k) => {
        delete next[k];
        if (k === "lat" || k === "lng") delete next.location;
      });
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!eventId) return;
    const e = validateEventForm(form, byCategory, activitiesReady);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      showRehashToast({ type: "error", message: "فیلدهای ضروری را کامل کن" });
      return;
    }

    setIsSubmitting(true);
    try {
      const gregorianStart = jalaliToGregorian(form.startTime);
      if (!gregorianStart) throw new Error("فرمت تاریخ/ساعت معتبر نیست.");

      const payload = {
        activityId: form.activityId,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: form.lat!,
        longitude: form.lng!,
        startTime: gregorianStart,
        maxParticipants: Number(form.capacity),
        durationMinutes: form.durationMinutes ?? undefined,
      };

      const res = await apiFetch(`/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await safeJson(res);

      if (!res.ok) {
        const code = body?.code ?? body;
        const message =
          body?.message ||
          (code === "NOT_HOST"
            ? "فقط میزبان می‌تواند ویرایش کند."
            : code === "INVALID_START"
              ? "زمان شروع باید در آینده باشد."
              : code === "BAD_CAPACITY"
                ? "ظرفیت باید بزرگ‌تر از صفر باشد."
                : code === "BAD_DURATION"
                  ? "مدت رویداد باید بین ۱ دقیقه تا ۲۴ ساعت باشد."
                  : code === "EVENT_ENDED"
                    ? "رویداد پایان یافته و قابل ویرایش نیست."
                    : code === "NO_COORDS"
                  ? "برای تغییر مکان، طول و عرض جغرافیایی هر دو لازم است."
                  : code === "ACTIVITY_NOT_FOUND"
                    ? "نوع فعالیت معتبر نیست."
                    : code === "EVENT_NOT_FOUND"
                      ? "رویداد یافت نشد."
                      : "ویرایش ناموفق بود.");
        throw new Error(message);
      }

      showRehashToast({ type: "success", message: "رویداد با موفقیت ویرایش شد" });
      router.push(`/events/${eventId}`);
    } catch (err: any) {
      showRehashToast({
        type: "error",
        message: err?.message || "خطا در ارتباط با سرور. دوباره تلاش کن.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!eventId || loadingEvent) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas">
        <Spinner className="text-gold-500" size="lg" />
        <RehashText className="text-sm text-content-muted">
          در حال بارگذاری برای ویرایش...
        </RehashText>
      </div>
    );
  }

  if (eventError) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
        <RehashText className="text-sm text-content-muted">{eventError}</RehashText>
        <RehashBackLink href={`/events/${eventId}`} label="بازگشت" />
      </div>
    );
  }

  return (
    <EventForm
      mode="edit"
      form={form}
      errors={errors}
      activities={byCategory}
      activitiesLoading={activitiesLoading && !byCategory}
      onChange={onChange}
      onRetryActivities={() => loadActivities(true)}
      pickerUrl={pickerUrl}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel="ذخیره تغییرات"
      hero={{
        title: "ویرایش رویداد",
        subtitle: "جزئیات رویدادت را به‌روزرسانی کن.",
        backHref: `/events/${eventId}`,
      }}
    />
  );
}
