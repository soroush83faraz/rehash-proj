// app/(user)/AddEvent/AddEventClient.tsx — thin create wrapper around the shared
// EventForm. Keeps the POST /events contract, the activities catalog, the location
// round-trip, and a module-level draft store that survives the picker navigation.
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { jalaliToGregorian } from "@/app/utils/date";
import { useActivitiesStore, ensureActivities } from "@/store/activities";
import {
  createEventDraftStore,
  type EventFormState,
} from "@/store/eventDraft";
import EventForm from "@/components/event-form/EventForm";
import { validateEventForm } from "@/components/event-form/validate";

// module-level → the draft survives the round-trip to the location picker
const useCreateDraft = createEventDraftStore();

async function readBody(res: Response): Promise<{ text: string; json: any | null }> {
  const text = await res.text().catch(() => "");
  let json: any | null = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  return { text, json };
}

export default function AddEventClient() {
  const router = useRouter();
  const params = useSearchParams();

  const form = useCreateDraft((s) => s.form);
  const errors = useCreateDraft((s) => s.errors);
  const setForm = useCreateDraft((s) => s.setForm);
  const setErrors = useCreateDraft((s) => s.setErrors);
  const reset = useCreateDraft((s) => s.reset);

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

  // location round-trip: ?fromPicker=1&lat&lng → into the draft
  const fromPicker = params.get("fromPicker");
  const latQuery = params.get("lat");
  const lngQuery = params.get("lng");
  useEffect(() => {
    if (!fromPicker) return;
    const lat = Number(latQuery);
    const lng = Number(lngQuery);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setForm({ lat, lng });
    setErrors((e) => ({ ...e, location: undefined }));
  }, [fromPicker, latQuery, lngQuery, setForm, setErrors]);

  const onChange = (patch: Partial<EventFormState>) => {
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

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    const e = validateEventForm(form, byCategory, activitiesReady);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      showRehashToast({ type: "error", message: "فیلدهای ضروری را کامل کن" });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        activityId: form.activityId,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: form.lat!,
        longitude: form.lng!,
        startTime: jalaliToGregorian(form.startTime),
        maxParticipants: Number(form.capacity),
        durationMinutes: form.durationMinutes ?? undefined,
      };

      const res = await apiFetch(`/events`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const body = await readBody(res);

      if (!res.ok) {
        const msg =
          (body.json && (body.json.message || body.json.code)) ||
          body.text?.trim() ||
          `HTTP ${res.status}`;
        throw new Error(msg);
      }

      showRehashToast({ type: "success", message: "رویداد با موفقیت ساخته شد" });
      reset();
      router.push(`/events/${body.json?.id}`);
    } catch (err: any) {
      showRehashToast({
        type: "error",
        message: err?.message || "خطا در ارتباط با سرور. دوباره تلاش کن.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <EventForm
      mode="create"
      form={form}
      errors={errors}
      activities={byCategory}
      activitiesLoading={activitiesLoading && !byCategory}
      onChange={onChange}
      onRetryActivities={() => loadActivities(true)}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel="ساخت رویداد"
      hero={{
        title: "رویداد تازه بساز",
        subtitle: "یک رویداد انتخاب کن، جزئیات را بنویس و روی نقشه پینش کن.",
        backHref: "/",
      }}
    />
  );
}
