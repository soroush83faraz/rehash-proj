// Shared validation for the create + edit event forms (kept in one place so the
// two pages can't drift). Mirrors the server's required-field + future-start rules.
import type { ActivitiesByCategory, ActivityCategory } from "@/store/activities";
import type { EventFormErrors, EventFormState } from "@/store/eventDraft";
import { isPastJalaliString } from "./jalaliWheel";

const CATS: ActivityCategory[] = ["SPORTS", "FUN", "INTELLECTUAL"];

export function allActivityIds(a: ActivitiesByCategory | null): Set<string> {
  const s = new Set<string>();
  if (a) CATS.forEach((c) => (a[c] ?? []).forEach((x) => x?.id && s.add(x.id)));
  return s;
}

export function validateEventForm(
  form: EventFormState,
  activities: ActivitiesByCategory | null,
  activitiesReady: boolean
): EventFormErrors {
  const e: EventFormErrors = {};
  const ids = allActivityIds(activities);

  if (!form.activityId) e.activityId = "یک رویداد انتخاب کن";
  else if (!activitiesReady) e.activityId = "در حال دریافت رویدادها… کمی بعد تلاش کن";
  else if (ids.size > 0 && !ids.has(form.activityId))
    e.activityId = "این رویداد معتبر نیست (از گالری انتخاب کن)";

  if (!form.name.trim()) e.name = "نام رویداد را وارد کن";

  if (!form.startTime) e.startTime = "زمان شروع را انتخاب کن";
  else if (isPastJalaliString(form.startTime)) e.startTime = "زمان شروع باید در آینده باشد";

  const dur = form.durationMinutes;
  if (dur == null || !Number.isFinite(dur) || dur < 1) e.durationMinutes = "مدت رویداد را انتخاب کن";
  else if (dur > 24 * 60) e.durationMinutes = "مدت رویداد نمی‌تواند بیش از ۲۴ ساعت باشد";

  if (!form.capacity || Number.isNaN(Number(form.capacity)) || Number(form.capacity) <= 0)
    e.capacity = "ظرفیت معتبر وارد کن";

  if (form.lat === null || form.lng === null) e.location = "موقعیت را انتخاب کن";

  return e;
}
