// src/app/events/[id]/edit/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { create } from "zustand";
import dynamic from "next/dynamic";
import { Spinner } from "@heroui/react";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

import CategoryField from "@/app/(user)/AddEvent/components/CategoryField";
import SubcategoryField from "@/app/(user)/AddEvent/components/SubCategoryField";
import NameDescriptionFields from "@/app/(user)/AddEvent/components/NameDescriptionFields";
import DateTimeField from "@/app/(user)/AddEvent/components/DateTimeField";
import CapacityField from "@/app/(user)/AddEvent/components/CapacityField";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";
import JalaliDateTimeSheet from "@/app/(user)/AddEvent/components/JalaliDateTimeSheet";

import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

import type { EventDetailsApi } from "@/lib/api/events";
import { jalaliToGregorian } from "@/app/utils/date";

// Leaflet (in the map preview) touches `window` at import → load client-only.
const LocationPicker = dynamic(
  () => import("@/app/(user)/AddEvent/components/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-40 w-full animate-pulse rounded-xl border border-line bg-haze" />
    ),
  }
);

type ActivityCategory = "sports" | "fun" | "intellectual";

export type EditActivityState = {
  category: ActivityCategory | "";
  subcategory: string; // activityId
  name: string;
  description: string;
  startTime: string; // "۱۴۰۳/۱۰/۵ - ۱۸:۳۰"
  capacity: string;
  lat: number | null;
  lng: number | null;
};

export type FormErrors = Partial<Record<keyof EditActivityState | "location", string>>;

type BackendActivity = { id: string; name: string; showcaseImageUrl?: string };
type BackendKey = "SPORTS" | "FUN" | "INTELLECTUAL";
type BackendActivitiesResponse = { data: Partial<Record<BackendKey, BackendActivity[]>> };
type OptionsState = Record<ActivityCategory, BackendActivity[]>;

const KEY_TO_CATEGORY: Record<BackendKey, ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

const INITIAL_FORM: EditActivityState = {
  category: "",
  subcategory: "",
  name: "",
  description: "",
  startTime: "",
  capacity: "",
  lat: null,
  lng: null,
};

type EditEventDraftStore = {
  form: EditActivityState;
  errors: FormErrors;
  setForm: (updater: EditActivityState | ((p: EditActivityState) => EditActivityState)) => void;
  setErrors: (updater: FormErrors | ((p: FormErrors) => FormErrors)) => void;
  reset: () => void;
};

const useEditEventDraftStore = create<EditEventDraftStore>((set) => ({
  form: INITIAL_FORM,
  errors: {},
  setForm: (updater) =>
    set((state) => ({
      form: typeof updater === "function" ? (updater as any)(state.form) : updater,
    })),
  setErrors: (updater) =>
    set((state) => ({
      errors: typeof updater === "function" ? (updater as any)(state.errors) : updater,
    })),
  reset: () => set({ form: INITIAL_FORM, errors: {} }),
}));

async function safeJson(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/** ===================== Jalali UI formatting (IN THIS FILE) ===================== **/

function parseBackendDate(input: string): Date | null {
  if (!input) return null;

  const isoLike = input.includes("T") ? input : input.replace(" ", "T");

  // اگر ساعتت جابجا میشه این true باشه
  const ASSUME_UTC = true;

  const normalized = ASSUME_UTC ? (isoLike.endsWith("Z") ? isoLike : `${isoLike}Z`) : isoLike;

  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function backendToJalaliUiString(input: string): string {
  if (!input) return "";

  const d = parseBackendDate(input);
  if (!d) return input;

  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return `${get("year")}/${get("month")}/${get("day")} - ${get("hour")}:${get("minute")}`;
}

/** ============================================================================== **/

function categoryFromActivityId(activityId: string, activities: OptionsState): ActivityCategory | "" {
  if (!activityId) return "";
  if (activities.sports.some((a) => a.id === activityId)) return "sports";
  if (activities.fun.some((a) => a.id === activityId)) return "fun";
  if (activities.intellectual.some((a) => a.id === activityId)) return "intellectual";
  return "";
}

export default function EditEventPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = params?.id;

  const eventId =
    typeof rawId === "string" ? rawId : Array.isArray(rawId) ? rawId[0] : undefined;

  const searchParams = useSearchParams();
  const fromPicker = searchParams.get("fromPicker"); // "1"
  const latQuery = searchParams.get("lat");
  const lngQuery = searchParams.get("lng");

  // ✅ اگر کاربر لوکیشن رو تغییر بده، دیگه از بک overwrite نمی‌کنیم
  const [locationTouched, setLocationTouched] = useState(false);

  const form = useEditEventDraftStore((s) => s.form);
  const setForm = useEditEventDraftStore((s) => s.setForm);

  const errors = useEditEventDraftStore((s) => s.errors);
  const setErrors = useEditEventDraftStore((s) => s.setErrors);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);

  const [activities, setActivities] = useState<OptionsState>({
    sports: [],
    fun: [],
    intellectual: [],
  });
  const [activitiesLoaded, setActivitiesLoaded] = useState(false);

  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  // ✅ اگر با fromPicker برگشتی، از همین ابتدا touched حسابش کن
  useEffect(() => {
    if (fromPicker) setLocationTouched(true);
  }, [fromPicker]);

  // Load activities list
  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      try {
        const res = await apiFetch("/activities");
        if (!res.ok) {
          if (!cancelled) setActivitiesLoaded(true);
          return;
        }

        const json = (await safeJson(res)) as BackendActivitiesResponse | null;
        const dataObj = json?.data ?? {};
        const grouped: OptionsState = { sports: [], fun: [], intellectual: [] };

        (Object.entries(dataObj) as [BackendKey, BackendActivity[]][]).forEach(([key, arr]) => {
          const cat = KEY_TO_CATEGORY[key];
          if (!cat || !Array.isArray(arr)) return;
          grouped[cat] = arr.filter((x) => x?.id && x?.name);
        });

        if (!cancelled) {
          setActivities(grouped);
          setActivitiesLoaded(true);
        }
      } catch {
        if (!cancelled) setActivitiesLoaded(true);
      }
    }

    loadActivities();
    return () => {
      cancelled = true;
    };
  }, []);

  // ✅ Sync location from picker (جلوگیری از NaN)
  useEffect(() => {
    if (!fromPicker) return;

    const lat = Number(latQuery);
    const lng = Number(lngQuery);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    setLocationTouched(true);
    setForm((p) => ({ ...p, lat, lng }));
  }, [fromPicker, latQuery, lngQuery, setForm]);

  // Load event and prefill form
  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    async function loadEvent() {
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

        const patch: Partial<EditActivityState> = {
          subcategory: data.activity?.id ?? "",
          name: data.name ?? "",
          description: data.description ?? "",
          startTime: backendToJalaliUiString(data.startTime),
          capacity: String(data.maxParticipants ?? ""),
        };

        // ✅ فقط وقتی کاربر لوکیشن رو تغییر نداده و از picker هم نیومده
        const shouldSetLocationFromBackend = !fromPicker && !locationTouched;

        if (shouldSetLocationFromBackend) {
          patch.lat = data.location?.latitude ?? null;
          patch.lng = data.location?.longitude ?? null;
        }

        if (!cancelled) setForm((p) => ({ ...p, ...patch }));
      } catch {
        if (!cancelled) setEventError("ارتباط با سرور برقرار نشد.");
      } finally {
        if (!cancelled) setLoadingEvent(false);
      }
    }

    loadEvent();
    return () => {
      cancelled = true;
    };
  }, [eventId, setForm, fromPicker, locationTouched]);

  // After activities loaded, set category based on prefilled activityId
  useEffect(() => {
    if (!activitiesLoaded) return;
    if (!form.subcategory) return;
    if (form.category) return;

    const cat = categoryFromActivityId(form.subcategory, activities);
    if (cat) setForm((p) => ({ ...p, category: cat }));
  }, [activitiesLoaded, activities, form.subcategory, form.category, setForm]);

  // ✅ picker url: برگرد به همین صفحه ادیت
  const pickerUrl = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set("to", `/events/${eventId}/edit`);
    if (form.lat != null && form.lng != null && Number.isFinite(form.lat) && Number.isFinite(form.lng)) {
      qs.set("lat", String(form.lat));
      qs.set("lng", String(form.lng));
    }
    return `/AddEvent/location-picker?${qs.toString()}`;
  }, [eventId, form.lat, form.lng]);

  const validActivityIds = useMemo(() => {
    const s = new Set<string>();
    (["sports", "fun", "intellectual"] as ActivityCategory[]).forEach((cat) => {
      activities[cat].forEach((a) => s.add(a.id));
    });
    return s;
  }, [activities]);

  // Validation
  const validate = (): boolean => {
    const e: FormErrors = {};

    if (!form.category) e.category = "نوع فعالیت الزامی است";

    if (!form.subcategory) e.subcategory = "نوع فعالیت را مشخص کن";
    else if (!activitiesLoaded) e.subcategory = "در حال دریافت فعالیت‌ها... کمی بعد تلاش کن";
    else if (validActivityIds.size > 0 && !validActivityIds.has(form.subcategory))
      e.subcategory = "این فعالیت معتبر نیست (از لیست انتخاب کن)";

    if (!form.name.trim()) e.name = "نام فعالیت را وارد کن";
    if (!form.startTime) e.startTime = "زمان شروع را انتخاب کن";

    if (!form.capacity || Number.isNaN(Number(form.capacity)) || Number(form.capacity) <= 0)
      e.capacity = "ظرفیت عددی معتبر وارد کن";

    if (form.lat === null || form.lng === null || !Number.isFinite(form.lat) || !Number.isFinite(form.lng))
      e.location = "موقعیت را انتخاب کن";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!eventId) return;

    if (!validate()) {
      showRehashToast({ type: "error", message: "فیلدهای ضروری را کامل کن" });
      return;
    }

    setIsSubmitting(true);

    try {
      const gregorianStart = jalaliToGregorian(form.startTime);
      if (!gregorianStart) throw new Error("فرمت تاریخ/ساعت معتبر نیست.");

      const payload = {
        activityId: form.subcategory,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: form.lat!,
        longitude: form.lng!,
        startTime: gregorianStart,
        maxParticipants: Number(form.capacity),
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
      <div className="flex h-full min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas">
        <Spinner className="text-gold-500" size="lg" />
        <RehashText className="text-sm text-content-muted">
          در حال بارگذاری برای ویرایش...
        </RehashText>
      </div>
    );
  }

  if (eventError) {
    return (
      <div className="flex h-full min-h-screen w-full flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
        <RehashText className="text-sm text-content-muted">
          {eventError}
        </RehashText>
        <RehashBackLink href={`/events/${eventId}`} label="بازگشت" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="relative min-h-screen bg-canvas pb-28">
      <div className="px-5 pt-6 mb-4">
        <RehashBackLink href={`/events/${eventId}`} />
      </div>

      <div className="px-5 flex flex-col gap-5 mt-4">
        <CategoryField
          value={form.category}
          error={errors.category}
          onChange={(v) => setForm((p) => ({ ...p, category: v, subcategory: "" }))}
        />

        <SubcategoryField
          category={form.category}
          value={form.subcategory}
          error={errors.subcategory}
          onChange={(v) => setForm((p) => ({ ...p, subcategory: v }))}
        />

        <NameDescriptionFields
          name={form.name}
          description={form.description}
          nameError={errors.name}
          onChangeName={(name) => setForm((p) => ({ ...p, name }))}
          onChangeDescription={(description) => setForm((p) => ({ ...p, description }))}
        />

        <DateTimeField value={form.startTime} error={errors.startTime} onOpen={() => setIsDateModalOpen(true)} />

        <CapacityField value={form.capacity} error={errors.capacity} onChange={(capacity) => setForm((p) => ({ ...p, capacity }))} />

        <LocationPicker lat={form.lat} lng={form.lng} error={errors.location} url={pickerUrl} />
      </div>

      <SubmitBar isLoading={isSubmitting} onSubmit={handleSubmit} text="ویرایش فعالیت" />

      <JalaliDateTimeSheet
        isOpen={isDateModalOpen}
        onClose={() => setIsDateModalOpen(false)}
        initialValue={form.startTime || undefined}
        onConfirm={(date) => {
          setForm((p) => ({ ...p, startTime: date }));
          setErrors((p) => ({ ...p, startTime: undefined }));
          setIsDateModalOpen(false);
        }}
      />
    </div>
  );
}
