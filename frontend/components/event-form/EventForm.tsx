"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CalendarClock, ChevronLeft, MapPin } from "lucide-react";

import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";
import type { ActivitiesByCategory } from "@/store/activities";
import type { EventFormErrors, EventFormState } from "@/store/eventDraft";

import ActivityGallery from "./ActivityGallery";
import CapacityStepper from "./CapacityStepper";
import JalaliWheelSheet from "./JalaliWheelSheet";

// Leaflet (in the map preview) touches `window` at import → client-only.
const LocationPicker = dynamic(
  () => import("@/app/(user)/AddEvent/components/LocationPicker"),
  {
    ssr: false,
    loading: () => <div className="h-40 w-full animate-pulse rounded-xl bg-haze" />,
  }
);

const ERROR_ORDER: (keyof EventFormErrors)[] = [
  "activityId",
  "name",
  "startTime",
  "capacity",
  "location",
];

/**
 * Shared create/edit form. Continuous single-flow layout (no boxed sections): a
 * swipeable activity gallery as the hero, then borderless fields separated by
 * hairlines. Default site font (Vazirmatn) throughout. رویداد terminology.
 */
export default function EventForm({
  mode,
  form,
  errors,
  activities,
  activitiesLoading,
  onChange,
  onRetryActivities,
  pickerUrl,
  onSubmit,
  isSubmitting,
  submitLabel,
  hero,
}: {
  mode: "create" | "edit";
  form: EventFormState;
  errors: EventFormErrors;
  activities: ActivitiesByCategory | null;
  activitiesLoading: boolean;
  onChange: (patch: Partial<EventFormState>) => void;
  onRetryActivities?: () => void;
  pickerUrl?: string;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitLabel: string;
  hero: { title: string; subtitle: string; backHref: string };
}) {
  const [isDateOpen, setIsDateOpen] = useState(false);
  const wantScroll = useRef(false);

  useEffect(() => {
    if (!wantScroll.current) return;
    wantScroll.current = false;
    const firstKey = ERROR_ORDER.find((k) => errors[k]);
    if (!firstKey) return;
    const el = document.getElementById(`fld-${firstKey}`);
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, [errors]);

  const submit = () => {
    wantScroll.current = true;
    onSubmit();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-canvas pb-32">
      {/* header (plain, default font) */}
      <div className="px-5 pt-6">
        <RehashBackLink href={hero.backHref} />
        <h1 className="mt-3 text-title font-extrabold text-content">{hero.title}</h1>
        <p className="mt-1 text-body text-content-muted">{hero.subtitle}</p>
      </div>

      {/* activity gallery hero (full-bleed swipe) */}
      <div id="fld-activityId" className="mt-5 scroll-mt-24">
        <ActivityGallery
          activities={activities}
          loading={activitiesLoading}
          value={form.activityId}
          onChange={(activityId) => onChange({ activityId })}
          onRetry={onRetryActivities}
        />
        {errors.activityId && (
          <p role="alert" className="mt-1 px-5 text-center text-caption text-danger">
            {errors.activityId}
          </p>
        )}
      </div>

      {/* continuous form — borderless fields divided by hairlines, no boxy cards */}
      <div className="mx-auto mt-6 max-w-md px-5">
        <div className="divide-y divide-line">
          {/* name */}
          <div id="fld-name" className="scroll-mt-24 py-4">
            <input
              aria-label="نام رویداد"
              value={form.name}
              onChange={(e) => onChange({ name: e.target.value })}
              placeholder="نام رویداد را بنویس"
              className="w-full bg-transparent text-right text-subhead font-semibold text-content outline-none placeholder:font-normal placeholder:text-content-muted"
            />
            {errors.name && <p role="alert" className="mt-2 text-caption text-danger">{errors.name}</p>}
          </div>

          {/* description */}
          <div className="py-4">
            <textarea
              aria-label="توضیحات"
              value={form.description}
              onChange={(e) => onChange({ description: e.target.value })}
              rows={2}
              placeholder="توضیح کوتاه (اختیاری)"
              className="w-full resize-none bg-transparent text-right text-body text-content outline-none placeholder:text-content-muted"
            />
          </div>

          {/* date & time */}
          <button
            id="fld-startTime"
            type="button"
            onClick={() => setIsDateOpen(true)}
            className="flex w-full scroll-mt-24 items-center justify-between gap-3 py-4 text-right"
          >
            <span className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 shrink-0 text-content-muted" />
              <span className="flex flex-col">
                <span className="text-label text-content-muted">زمان شروع</span>
                <span className={`text-subhead font-semibold ${form.startTime ? "text-content" : "text-content-muted"}`}>
                  {form.startTime || "انتخاب تاریخ و ساعت"}
                </span>
              </span>
            </span>
            <ChevronLeft className="h-5 w-5 shrink-0 text-content-muted" />
          </button>
          {errors.startTime && <p role="alert" className="-mt-2 pb-1 text-caption text-danger">{errors.startTime}</p>}

          {/* capacity */}
          <div id="fld-capacity" className="scroll-mt-24 py-4">
            <CapacityStepper value={form.capacity} onChange={(capacity) => onChange({ capacity })} />
            {errors.capacity && <p role="alert" className="mt-2 text-caption text-danger">{errors.capacity}</p>}
          </div>

          {/* location */}
          <div id="fld-location" className="scroll-mt-24 py-4">
            <div className="mb-3 flex items-center gap-3">
              <MapPin className="h-5 w-5 text-content-muted" />
              <span className="text-subhead font-semibold text-content">مکان روی نقشه</span>
            </div>
            <LocationPicker bare lat={form.lat} lng={form.lng} url={pickerUrl} error={errors.location} />
          </div>
        </div>
      </div>

      <SubmitBar isLoading={isSubmitting} onSubmit={submit} text={submitLabel} />

      <JalaliWheelSheet
        isOpen={isDateOpen}
        onClose={() => setIsDateOpen(false)}
        value={form.startTime || undefined}
        onConfirm={(startTime) => {
          onChange({ startTime });
          setIsDateOpen(false);
        }}
      />
    </div>
  );
}
