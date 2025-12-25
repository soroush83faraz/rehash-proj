// src/app/events/[id]/edit/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { create } from "zustand";

import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";

import CategoryField from "@/app/(user)/AddEvent/components/CategoryField";
import SubcategoryField from "@/app/(user)/AddEvent/components/SubCategoryField";
import NameDescriptionFields from "@/app/(user)/AddEvent/components/NameDescriptionFields";
import DateTimeField from "@/app/(user)/AddEvent/components/DateTimeField";
import CapacityField from "@/app/(user)/AddEvent/components/CapacityField";
import LocationPicker from "@/app/(user)/AddEvent/components/LocationPicker";
import SubmitBar from "@/app/(user)/AddEvent/components/SubmitBar";
import JalaliDateTimeSheet from "@/app/(user)/AddEvent/components/JalaliDateTimeSheet";

import RehashText from "@/components/ui/typography/RehashText";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

import type { EventDetailsApi } from "@/lib/api/events";
import { jalaliToGregorian } from "@/app/utils/date";

type ActivityCategory = "sports" | "fun" | "intellectual";

export type EditActivityState = {
  category: ActivityCategory | "";
  subcategory: string; // activityId
  name: string;
  description: string;
  startTime: string; // UI string (your Jalali sheet)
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

function normalizeBackendDate(input: string): string {
  // backend: "YYYY-MM-DD HH:mm:ss"
  if (!input) return input;
  return input;
}

// Resolve category by activityId from activities list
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
  const fromPicker = searchParams.get("fromPicker");
  const latQuery = searchParams.get("lat");
  const lngQuery = searchParams.get("lng");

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

        // Prefill based on backend schema
        const patch: Partial<EditActivityState> = {
          subcategory: data.activity?.id ?? undefined, // activityId
          name: data.name ?? "",
          description: data.description ?? "",
          startTime: normalizeBackendDate(data.startTime),
          capacity: String(data.maxParticipants ?? ""),
          lat: data.location?.latitude ?? null,
          lng: data.location?.longitude ?? null,
        };

        if (!cancelled) {
          setForm((p) => ({ ...p, ...patch }));
        }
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
  }, [eventId, setForm]);

  // After activities loaded, set category based on prefilled activityId
  useEffect(() => {
    if (!activitiesLoaded) return;
    if (!form.subcategory) return;
    if (form.category) return;

    const cat = categoryFromActivityId(form.subcategory, activities);
    if (cat) {
      setForm((p) => ({ ...p, category: cat }));
    }
  }, [activitiesLoaded, activities, form.subcategory, form.category, setForm]);

  // Sync location from picker
  useEffect(() => {
    if (fromPicker && latQuery && lngQuery) {
      setForm((p) => ({
        ...p,
        lat: Number(latQuery),
        lng: Number(lngQuery),
      }));
    }
  }, [fromPicker, latQuery, lngQuery, setForm]);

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

    if (!form.subcategory) {
      e.subcategory = "نوع فعالیت را مشخص کن";
    } else if (!activitiesLoaded) {
      e.subcategory = "در حال دریافت فعالیت‌ها... کمی بعد تلاش کن";
    } else if (validActivityIds.size > 0 && !validActivityIds.has(form.subcategory)) {
      e.subcategory = "این فعالیت معتبر نیست (از لیست انتخاب کن)";
    }

    if (!form.name.trim()) e.name = "نام فعالیت را وارد کن";
    if (!form.startTime) e.startTime = "زمان شروع را انتخاب کن";

    if (!form.capacity || Number.isNaN(Number(form.capacity)) || Number(form.capacity) <= 0) {
      e.capacity = "ظرفیت عددی معتبر وارد کن";
    }

    if (form.lat === null || form.lng === null) {
      e.location = "موقعیت را انتخاب کن";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Submit => PATCH /events/:id
  const handleSubmit = async () => {
    if (!eventId) return;

    if (!validate()) {
      showRehashToast({ type: "error", message: "فیلدهای ضروری را کامل کن" });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        activityId: form.subcategory,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: form.lat!,
        longitude: form.lng!,
        startTime: jalaliToGregorian(form.startTime),
        maxParticipants: Number(form.capacity),
      };

      const res = await apiFetch(`/events/${eventId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        
        const errBody = await res.json().catch(() => null);
        if (!res.ok) {
          console.log("PATCH /events/:id failed", {
            status: res.status,
            statusText: res.statusText,
            payload,
            errBody,
          });
        if (errBody === "NOT_HOST") throw new Error("فقط میزبان می‌تواند ویرایش کند.");
        if (errBody === "INVALID_START") throw new Error("زمان شروع باید در آینده باشد.");
        if (errBody === "BAD_CAPACITY") throw new Error("ظرفیت باید بزرگ‌تر از صفر باشد.");
        if (errBody === "NO_COORDS") throw new Error("برای تغییر مکان، طول و عرض جغرافیایی هر دو لازم است.");
        if (errBody === "ACTIVITY_NOT_FOUND") throw new Error("نوع فعالیت معتبر نیست.");
        if (errBody === "EVENT_NOT_FOUND") throw new Error("رویداد یافت نشد.");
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

  if (!eventId || loadingEvent || eventError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <RehashText className="text-sm text-gray-500">
          {loadingEvent ? "در حال بارگذاری برای ویرایش..." : eventError ?? "خطا"}
        </RehashText>
      </div>
    );
  }

  return (
    <div dir="rtl" className="relative min-h-screen bg-white pb-28">
      <div className="px-5 pt-6 mb-4">
        <RehashBackLink href={`/events/${eventId}`} />
      </div>

      <div className="px-5 flex flex-col gap-5 mt-4">
        <CategoryField
          value={form.category}
          error={errors.category}
          onChange={(v) =>
            setForm((p) => ({
              ...p,
              category: v,
              subcategory: "",
            }))
          }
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

        <DateTimeField
          value={form.startTime}
          error={errors.startTime}
          onOpen={() => setIsDateModalOpen(true)}
        />

        <CapacityField
          value={form.capacity}
          error={errors.capacity}
          onChange={(capacity) => setForm((p) => ({ ...p, capacity }))}
        />

        <LocationPicker lat={form.lat} lng={form.lng} error={errors.location} />
      </div>

      <SubmitBar isLoading={isSubmitting} onSubmit={handleSubmit} texte="ادیت فعالیت" />

      <JalaliDateTimeSheet
        isOpen={isDateModalOpen}
        onClose={() => setIsDateModalOpen(false)}
        onConfirm={(date) => {
          setForm((p) => ({ ...p, startTime: date }));
          setErrors((p) => ({ ...p, startTime: undefined }));
          setIsDateModalOpen(false);
        }}
      />
    </div>
  );
}
