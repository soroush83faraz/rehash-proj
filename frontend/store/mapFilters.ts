// Persistent state for the home map ("/"). Module-level zustand so the applied
// filters AND the camera (center + zoom) survive navigating away and back, so
// the map returns exactly as it was left. Independent from /my-events.
import { create } from "zustand";
import type { ActivityCategory, MemberFilter } from "@/types/event";

export type DateFilter = { from?: string; to?: string } | null;
export type MapCamera = { lat: number; lng: number; zoom: number };

export const INITIAL_CAMERA: MapCamera = { lat: 35.7195, lng: 51.4078, zoom: 12 };

type Filters = {
  activities: string[];
  type: ActivityCategory | "";
  excludePast: boolean;
  memberFilter: MemberFilter;
  isHostOnly: boolean;
  dateFilter: DateFilter;
};

interface MapFiltersState extends Filters {
  camera: MapCamera;
  /** pick a category — clears specific activities (mutually exclusive) */
  setCategory: (type: ActivityCategory | "") => void;
  /** apply from the filter sheet; specific activities clear the category */
  applySheet: (p: Partial<Filters>) => void;
  setCamera: (c: MapCamera) => void;
}

export const useMapFilters = create<MapFiltersState>((set) => ({
  activities: [],
  type: "",
  excludePast: true,
  memberFilter: "ALL",
  isHostOnly: false,
  dateFilter: null,
  camera: INITIAL_CAMERA,
  setCategory: (type) => set({ type, activities: [] }),
  applySheet: (p) =>
    set((s) => {
      const next = { ...s, ...p };
      if (next.activities.length > 0) next.type = ""; // specifics win over category
      return {
        activities: next.activities,
        type: next.type,
        excludePast: next.excludePast,
        memberFilter: next.memberFilter,
        isHostOnly: next.isHostOnly,
        dateFilter: next.dateFilter,
      };
    }),
  setCamera: (camera) => set({ camera }),
}));
