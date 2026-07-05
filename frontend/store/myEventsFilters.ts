// Persistent state for the "رویدادهای من" (/my-events) page. Module-level zustand
// so the applied filters + active tab survive navigating away and back (local
// useState would reset on unmount). Independent from the home map — the two
// pages never share filter state.
import { create } from "zustand";

export type MyEventsDateFilter = { from?: string; to?: string } | null;
export type Lifecycle = "UPCOMING" | "ENDED";

interface MyEventsFiltersState {
  tab: Lifecycle;
  activities: string[];
  isHostOnly: boolean;
  dateFilter: MyEventsDateFilter;
  setTab: (tab: Lifecycle) => void;
  apply: (p: {
    activities: string[];
    isHostOnly: boolean;
    dateFilter: MyEventsDateFilter;
  }) => void;
  reset: () => void;
}

export const useMyEventsFilters = create<MyEventsFiltersState>((set) => ({
  tab: "UPCOMING",
  activities: [],
  isHostOnly: false,
  dateFilter: null,
  setTab: (tab) => set({ tab }),
  apply: (p) => set(p),
  reset: () => set({ tab: "UPCOMING", activities: [], isHostOnly: false, dateFilter: null }),
}));
