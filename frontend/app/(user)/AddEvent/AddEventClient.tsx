// app/(user)/AddEvent/AddEventClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import AddActivityHeader from "./components/AddEventHeader";
import CategoryField from "./components/CategoryField";
import SubcategoryField from "./components/SubCategoryField";
import NameDescriptionFields from "./components/NameDescriptionFields";
import DateTimeField from "./components/DateTimeField";
import CapacityField from "./components/CapacityField";
import SubmitBar from "./components/SubmitBar";
import JalaliDateTimeSheet from "./components/JalaliDateTimeSheet";
import { useSearchParams } from "next/navigation";
import { create } from "zustand";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { jalaliToGregorian } from "@/app/utils/date";

// Leaflet (in the map preview) touches `window` at import → load client-only.
const LocationPicker = dynamic(() => import("./components/LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-40 w-full animate-pulse rounded-xl border border-line bg-haze" />
  ),
});

// -----------------------------
// Types
// -----------------------------
type ActivityCategory = "sports" | "fun" | "intellectual";

export type NewActivityState = {
  category: ActivityCategory | "";
  subcategory: string; // might be activity name or id; we resolve to id
  name: string;
  description: string;
  startTime: string;
  capacity: string;
  lat: number | null;
  lng: number | null;
};

export type FormErrors = Partial<
  Record<keyof NewActivityState | "location", string>
>;

type BackendActivity = {
  id: string; // "football"
  name: string; // "فوتبال"
  showcaseImageUrl?: string;
};

type BackendKey = "SPORTS" | "FUN" | "INTELLECTUAL";

type BackendResponse = {
  message: string;
  data: Partial<Record<BackendKey, BackendActivity[]>>;
};

type OptionsState = Record<ActivityCategory, BackendActivity[]>;

const KEY_TO_CATEGORY: Record<BackendKey, ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

// -----------------------------
// ✅ Zustand draft store (added)
// -----------------------------
const INITIAL_FORM: NewActivityState = {
  category: "",
  subcategory: "",
  name: "",
  description: "",
  startTime: "",
  capacity: "",
  lat: null,
  lng: null,
};

type AddEventDraftStore = {
  form: NewActivityState;
  errors: FormErrors;
  setForm: (
    updater: NewActivityState | ((p: NewActivityState) => NewActivityState)
  ) => void;
  setErrors: (updater: FormErrors | ((p: FormErrors) => FormErrors)) => void;
  reset: () => void;
};

const useAddEventDraftStore = create<AddEventDraftStore>((set) => ({
  form: INITIAL_FORM,
  errors: {},
  setForm: (updater) =>
    set((state) => ({
      form: typeof updater === "function" ? (updater as any)(state.form) : updater,
    })),
  setErrors: (updater) =>
    set((state) => ({
      errors:
        typeof updater === "function" ? (updater as any)(state.errors) : updater,
    })),
  reset: () => set({ form: INITIAL_FORM, errors: {} }),
}));

// -----------------------------
// Helpers
// -----------------------------
function normalizeStartTime(input: string): string {
  // backend expects: "YYYY-MM-DD HH:mm:ss"
  if (!input) return input;

  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(input)) return input;

  // ISO -> backend format
  const m = input.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  if (m) return `${m[1]} ${m[2]}`;

  return input;
}

function parseBackendDate(s: string): Date | null {
  // parse "YYYY-MM-DD HH:mm:ss" reliably (local time)
  const m = s.match(
    /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/
  );
  if (!m) return null;
  const [_, yy, mm, dd, hh, mi, ss] = m;
  const d = new Date(
    Number(yy),
    Number(mm) - 1,
    Number(dd),
    Number(hh),
    Number(mi),
    Number(ss)
  );
  return Number.isNaN(d.getTime()) ? null : d;
}

async function readResponseBodySafely(res: Response): Promise<{
  text: string;
  json: any | null;
}> {
  // read as text first (works even if not JSON)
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

function extractErrorMessage(
  status: number,
  statusText: string,
  body: { text: string; json: any | null }
) {
  // Prefer backend {code,message}
  if (body.json && typeof body.json === "object") {
    return body.json.message || body.json.code || `HTTP ${status} ${statusText}`;
  }
  if (body.text?.trim()) return body.text.trim();
  return `HTTP ${status} ${statusText}`;
}

// -----------------------------
// Page Component (Client)
// -----------------------------
export default function AddEventClient() {
  const router = useRouter();

  // ✅ use zustand instead of local state
  const form = useAddEventDraftStore((s) => s.form);
  const setForm = useAddEventDraftStore((s) => s.setForm);

  const errors = useAddEventDraftStore((s) => s.errors);
  const setErrors = useAddEventDraftStore((s) => s.setErrors);

  const resetDraft = useAddEventDraftStore((s) => s.reset);

  const params = useSearchParams();
  const fromPicker = params.get("fromPicker");
  const latQuery = params.get("lat");
  const lngQuery = params.get("lng");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);

  const [activities, setActivities] = useState<OptionsState>({
    sports: [],
    fun: [],
    intellectual: [],
  });
  const [activitiesLoaded, setActivitiesLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      try {
        const res = await apiFetch("/activities", { method: "GET" });
        const body = await readResponseBodySafely(res);

        if (!res.ok) {
          console.log("GET /activities failed:", { status: res.status, body });
          if (!cancelled) setActivitiesLoaded(true); // loaded attempt finished
          return;
        }

        const json: BackendResponse = body.json;
        const dataObj = json?.data ?? {};

        const grouped: OptionsState = { sports: [], fun: [], intellectual: [] };

        (Object.entries(dataObj) as [BackendKey, BackendActivity[]][]).forEach(
          ([key, arr]) => {
            const cat = KEY_TO_CATEGORY[key];
            if (!cat || !Array.isArray(arr)) return;
            grouped[cat] = arr.filter((x) => x?.id && x?.name);
          }
        );

        if (!cancelled) {
          setActivities(grouped);
          setActivitiesLoaded(true);
        }
      } catch (e) {
        console.log("GET /activities threw:", e);
        if (!cancelled) setActivitiesLoaded(true);
      }
    }

    loadActivities();
    return () => {
      cancelled = true;
    };
  }, []);

  const validActivityIds = useMemo(() => {
    const s = new Set<string>();
    (["sports", "fun", "intellectual"] as ActivityCategory[]).forEach((cat) => {
      activities[cat].forEach((a) => s.add(a.id));
    });
    return s;
  }, [activities]);

  const nameToIdMap = useMemo(() => {
    const m = new Map<string, string>();
    (["sports", "fun", "intellectual"] as ActivityCategory[]).forEach((cat) => {
      activities[cat].forEach((a) => m.set(a.name, a.id));
    });
    return m;
  }, [activities]);

  const resolvedActivityId = useMemo(() => {
    if (!form.subcategory) return "";
    if (validActivityIds.has(form.subcategory)) return form.subcategory;
    const byName = nameToIdMap.get(form.subcategory);
    return byName || form.subcategory;
  }, [form.subcategory, validActivityIds, nameToIdMap]);

  useEffect(() => {
    if (fromPicker && latQuery && lngQuery) {
      setForm((p) => ({
        ...p,
        lat: Number(latQuery),
        lng: Number(lngQuery),
      }));
    }
  }, [fromPicker, latQuery, lngQuery, setForm]);

  // -----------------------------
  // Validation
  // -----------------------------
  const validate = (): boolean => {
    const e: FormErrors = {};

    if (!form.category) e.category = "نوع فعالیت الزامی است";

    // prevent ACTIVITY_NOT_FOUND by requiring activities loaded + valid id
    if (!form.subcategory) {
      e.subcategory = "نوع فعالیت را مشخص کن";
    } else if (!activitiesLoaded) {
      e.subcategory = "در حال دریافت فعالیت‌ها... کمی بعد تلاش کن";
    } else if (
      validActivityIds.size > 0 &&
      !validActivityIds.has(resolvedActivityId)
    ) {
      e.subcategory = "این فعالیت معتبر نیست (از لیست انتخاب کن)";
    }

    if (!form.name.trim()) e.name = "نام فعالیت را وارد کن";

    if (
      !form.capacity ||
      Number.isNaN(Number(form.capacity)) ||
      Number(form.capacity) <= 0
    ) {
      e.capacity = "ظرفیت عددی معتبر وارد کن";
    }

    if (form.lat === null || form.lng === null) {
      e.location = "موقعیت را انتخاب کن";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // -----------------------------
  // Submit Handler (POST /events)
  // -----------------------------
  const handleSubmit = async () => {
    if (!validate()) {
      showRehashToast({ type: "error", message: "فیلدهای ضروری را کامل کن" });
      return;
    }

    setIsSubmitting(true);

    try {
      const payloadA = {
        activityId: resolvedActivityId,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: form.lat!,
        longitude: form.lng!,
        startTime: jalaliToGregorian(form.startTime),
        maxParticipants: Number(form.capacity),
      };

      const res = await apiFetch(`/events`, {
        method: "POST",
        body: JSON.stringify(payloadA),
      });

      const body = await readResponseBodySafely(res);

      if (!res.ok) {
        console.log("POST /events failed:", {
          status: res.status,
          statusText: res.statusText,
          payload: payloadA,
          responseText: body.text,
          responseJson: body.json,
        });

        const msg = extractErrorMessage(res.status, res.statusText, body);
        throw new Error(msg);
      }

      showRehashToast({ type: "success", message: "رویداد با موفقیت ساخته شد" });

      // ✅ reset zustand draft
      resetDraft();
      router.push(`/events/${body.json?.id}`);
    } catch (err: any) {
      console.error("Create event error:", err);
      showRehashToast({
        type: "error",
        message: err?.message || "خطا در ارتباط با سرور. دوباره تلاش کن.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir="rtl" className="relative min-h-screen bg-canvas pb-28">
      <AddActivityHeader />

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
          onChangeDescription={(description) =>
            setForm((p) => ({ ...p, description }))
          }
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

      <SubmitBar isLoading={isSubmitting} onSubmit={handleSubmit} text="افزودن فعالیت" />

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
