"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { CalendarClock, ChevronLeft } from "lucide-react";

import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";
import type { ActivitiesByCategory } from "@/store/activities";
import type { EventFormErrors, EventFormState } from "@/store/eventDraft";

import ActivityGallery from "./ActivityGallery";
import CapacityStepper from "./CapacityStepper";
import DurationWheel from "./DurationWheel";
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
  "durationMinutes",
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
    <div dir="rtl" className="min-h-screen bg-canvas pb-32 md:pr-60">
      {/* modern sticky app-bar (back + title) */}
      <RehashAppBar title={hero.title} backHref={hero.backHref} sticky />

      {/* twilight-gradient hero: swipeable activity gallery floats on brand color */}
      <div
        id="fld-activityId"
        className="relative scroll-mt-24 overflow-hidden rounded-b-[var(--radius-xl)] pt-4 pb-5 shadow-elev-2"
        style={{ background: "var(--grad-twilight)" }}
      >
        <p className="px-5 pb-2 text-center text-body text-white/70">{hero.subtitle}</p>
        <ActivityGallery
          activities={activities}
          loading={activitiesLoading}
          value={form.activityId}
          onChange={(activityId) => onChange({ activityId })}
          onRetry={onRetryActivities}
          onDark
        />
        {errors.activityId && (
          <p role="alert" className="mt-1 px-5 text-center text-caption text-white">
            {errors.activityId}
          </p>
        )}
      </div>

      {/* fields — labeled, filled controls (clearly distinct, uniform) */}
      <div className="mx-auto mt-8 max-w-2xl space-y-5 px-5">
        <Field id="name" label="نام رویداد" required error={errors.name}>
          <input
            aria-label="نام رویداد"
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="مثلاً فوتبال دوستانهٔ جمعه"
            className={FILLED}
          />
        </Field>

        <Field id="description" label="توضیحات" hint="اختیاری">
          <textarea
            aria-label="توضیحات"
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            rows={3}
            placeholder="جزئیاتی که شرکت‌کننده‌ها باید بدانند"
            className={`${FILLED} resize-none`}
          />
        </Field>

        <Field id="startTime" label="زمان شروع" required error={errors.startTime}>
          <button
            type="button"
            onClick={() => setIsDateOpen(true)}
            className={`${FILLED} flex items-center justify-between gap-3`}
          >
            <span className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 shrink-0 text-content-muted" />
              <span className={form.startTime ? "text-content" : "text-content-muted"}>
                {form.startTime || "انتخاب تاریخ و ساعت"}
              </span>
            </span>
            <ChevronLeft className="h-5 w-5 shrink-0 text-content-muted" />
          </button>
        </Field>

        <Field id="durationMinutes" label="مدت رویداد" required hint="حداکثر ۲۴ ساعت" error={errors.durationMinutes}>
          <DurationWheel
            value={form.durationMinutes}
            onChange={(durationMinutes) => onChange({ durationMinutes })}
          />
        </Field>

        <Field id="capacity" label="ظرفیت" required hint="حداکثر شرکت‌کننده‌ها" error={errors.capacity}>
          <div className="rounded-[var(--radius-md)] bg-haze px-4 py-2.5">
            <CapacityStepper value={form.capacity} onChange={(capacity) => onChange({ capacity })} />
          </div>
        </Field>

        <Field id="location" label="مکان روی نقشه" required error={errors.location}>
          <LocationPicker bare lat={form.lat} lng={form.lng} url={pickerUrl} />
        </Field>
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

const FILLED =
  "w-full rounded-[var(--radius-md)] border border-transparent bg-haze px-4 py-3 text-right text-body text-content outline-none transition-colors placeholder:text-content-muted focus:border-accent";

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div id={`fld-${id}`} className="scroll-mt-24 space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-label font-semibold text-content">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
        {hint && <span className="text-caption text-content-muted">{hint}</span>}
      </div>
      {children}
      {error && <p role="alert" className="text-caption text-danger">{error}</p>}
    </div>
  );
}
