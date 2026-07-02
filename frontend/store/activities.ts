// Persisted catalog of activities (event types/categories). Cached in
// localStorage so we don't re-fetch /activities on every mount/page.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiFetch } from "@/lib/api";
import type { ActivityCategory } from "@/types/event";
export type { ActivityCategory } from "@/types/event";

export type ActivityItem = { id: string; name: string; showcaseImageUrl?: string };
export type ActivitiesByCategory = Record<ActivityCategory, ActivityItem[]>;

interface ActivitiesState {
  byCategory: ActivitiesByCategory | null;
  fetchedAt: number | null;
  setActivities: (data: ActivitiesByCategory) => void;
}

export const useActivitiesStore = create<ActivitiesState>()(
  persist(
    (set) => ({
      byCategory: null,
      fetchedAt: null,
      setActivities: (data) => set({ byCategory: data, fetchedAt: Date.now() }),
    }),
    { name: "rehash-activities", version: 3 }
  )
);

const TTL_MS = 24 * 60 * 60 * 1000; // refresh at most once per day

/**
 * Returns the cached catalog immediately if fresh; otherwise fetches once and
 * caches it. Safe to call on every mount — it no-ops when the cache is warm.
 */
export async function ensureActivities(force = false): Promise<ActivitiesByCategory | null> {
  const { byCategory, fetchedAt, setActivities } = useActivitiesStore.getState();
  const fresh = byCategory && fetchedAt && Date.now() - fetchedAt < TTL_MS;
  if (fresh && !force) return byCategory;
  try {
    const res = await apiFetch("/activities");
    if (!res.ok) return byCategory;
    const json = await res.json();
    if (json?.data) {
      setActivities(json.data as ActivitiesByCategory);
      return json.data as ActivitiesByCategory;
    }
  } catch {
    /* keep whatever cache we have */
  }
  return byCategory;
}
