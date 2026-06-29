"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Input, Textarea } from "@heroui/react";
import { CalendarClock, ChevronLeft } from "lucide-react";

import RehashBackLink from "@/components/ui/navigation/RehashBackLink";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";
import type { ActivitiesByCategory } from "@/store/activities";
import type { EventFormErrors, EventFormState } from "@/store/eventDraft";

import FormSection from "./FormSection";
import ActivityGrid from "./ActivityGrid";
import CapacityStepper from "./CapacityStepper";
import JalaliWheelSheet from "./JalaliWheelSheet";

// Leaflet (in the map preview) touches `window` at import → client-only.
const LocationPicker = dynamic(
  () => import("@/app/(user)/AddEvent/components/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-40 w-full animate-pulse rounded-xl border border-line bg-haze" />
    ),
  }
);

// section order = scroll-to-error priority
const ERROR_ORDER: (keyof EventFormErrors)[] = [
  "activityId",
  "name",
  "startTime",
  "capacity",
  "location",
];

const fieldInputClasses = {
  inputWrapper:
    "bg-surface border border-line data-[hover=true]:border-content-muted group-data-[focus-visible=true]:border-accent data-[focus=true]:border-accent shadow-none",
  input: "text-right text-body text-content placeholder:text-content-muted",
};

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

  // after a failed submit, bring the first errored section into view
  useEffect(() => {
    if (!wantScroll.current) return;
    wantScroll.current = false;
    const firstKey = ERROR_ORDER.find((k) => errors[k]);
    if (!firstKey) return;
    const el = document.getElementById(`fs-${firstKey}`);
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
      {/* (A) Hero */}
      <header
        className="rounded-b-[var(--radius-xl)] px-5 pb-8 pt-6 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <RehashBackLink href={hero.backHref} className="text-white/70 hover:text-white" />
        <h1 className="mt-4 font-display text-title font-extrabold text-white">
          {hero.title}
        </h1>
        <p className="mt-1 text-body text-white/65">{hero.subtitle}</p>
      </header>

      <div className="mx-auto max-w-md space-y-6 px-4 pt-6">
        {/* (B) Activity */}
        <FormSection
          id="activityId"
          title="چه فعالیتی؟"
          required
          error={errors.activityId}
        >
          <ActivityGrid
            activities={activities}
            loading={activitiesLoading}
            value={form.activityId}
            onChange={(activityId) => onChange({ activityId })}
            onRetry={onRetryActivities}
            autoTab={mode === "edit"}
          />
        </FormSection>

        {/* (C) Name + Description */}
        <FormSection id="name" title="درباره رویداد" required error={errors.name}>
          <div className="space-y-3">
            <Input
              aria-label="نام رویداد"
              value={form.name}
              onValueChange={(name) => onChange({ name })}
              variant="bordered"
              radius="lg"
              placeholder="نام رویداد (مثلاً فوتبال دوستانه)"
              classNames={fieldInputClasses}
            />
            <Textarea
              aria-label="توضیحات"
              value={form.description}
              onValueChange={(description) => onChange({ description })}
              variant="bordered"
              radius="lg"
              minRows={3}
              placeholder="توضیح کوتاه (اختیاری) — جزئیاتی که شرکت‌کننده‌ها باید بدانند"
              classNames={fieldInputClasses}
            />
          </div>
        </FormSection>

        {/* (D) Date & time */}
        <FormSection id="startTime" title="چه زمانی؟" required error={errors.startTime}>
          <button
            type="button"
            onClick={() => setIsDateOpen(true)}
            className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border border-line bg-haze px-4 py-3.5 text-right transition-colors hover:border-content-muted"
          >
            <span className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 text-content-muted" />
              <span
                className={`text-body ${form.startTime ? "text-content" : "text-content-muted"}`}
              >
                {form.startTime || "انتخاب تاریخ و ساعت"}
              </span>
            </span>
            <ChevronLeft className="h-5 w-5 text-content-muted" />
          </button>
        </FormSection>

        {/* (E) Capacity */}
        <FormSection
          id="capacity"
          title="ظرفیت"
          required
          hint="حداکثر شرکت‌کننده‌ها"
          error={errors.capacity}
        >
          <CapacityStepper
            value={form.capacity}
            onChange={(capacity) => onChange({ capacity })}
          />
        </FormSection>

        {/* (F) Location — LocationPicker is its own surface card (label + error) */}
        <div id="fs-location" className="scroll-mt-24">
          <LocationPicker
            lat={form.lat}
            lng={form.lng}
            url={pickerUrl}
            error={errors.location}
          />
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
