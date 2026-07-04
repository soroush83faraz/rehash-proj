// Shared draft store for the create + edit event forms. A factory returns a
// module-level zustand store so the draft survives client navigation (e.g. the
// round-trip to the full-screen location picker) — same behavior as the old
// per-page stores, but now one shared shape consumed by EventForm.
import { create } from "zustand";

export type EventFormState = {
  activityId: string;
  name: string;
  description: string;
  startTime: string; // Jalali display string "۱۴۰۳/۰۵/۲۶ - ۱۸:۳۰"
  durationMinutes: number | null; // mandatory; 1..1440 (24h). null = unset
  capacity: string; // ASCII integer string ("" until chosen)
  lat: number | null;
  lng: number | null;
};

export type EventFormErrorKey = keyof EventFormState | "location";
export type EventFormErrors = Partial<Record<EventFormErrorKey, string>>;

export const EMPTY_EVENT_FORM: EventFormState = {
  activityId: "",
  name: "",
  description: "",
  startTime: "",
  durationMinutes: 120,
  capacity: "",
  lat: null,
  lng: null,
};

export type EventDraftStore = {
  form: EventFormState;
  errors: EventFormErrors;
  setForm: (
    patch: Partial<EventFormState> | ((p: EventFormState) => EventFormState)
  ) => void;
  setErrors: (
    e: EventFormErrors | ((p: EventFormErrors) => EventFormErrors)
  ) => void;
  reset: (next?: EventFormState) => void;
};

export function createEventDraftStore(initial: EventFormState = EMPTY_EVENT_FORM) {
  return create<EventDraftStore>((set) => ({
    form: initial,
    errors: {},
    setForm: (patch) =>
      set((s) => ({
        form:
          typeof patch === "function"
            ? (patch as (p: EventFormState) => EventFormState)(s.form)
            : { ...s.form, ...patch },
      })),
    setErrors: (e) =>
      set((s) => ({
        errors: typeof e === "function" ? (e as (p: EventFormErrors) => EventFormErrors)(s.errors) : e,
      })),
    reset: (next) => set({ form: next ?? initial, errors: {} }),
  }));
}
