// app/(user)/my-events/page.tsx
// "رویدادهای من" — the events the user hosts or has joined, split into two
// segmented tabs (پیش‌رو / برگزارشده). Each tab paginates independently server-side
// (filter.lifecycle) and renders a richer card that shows role (host) + live/ended state.
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { ActivityCategory, Event } from "@/types/event";

import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import EmptyState from "@/components/ui/feedback/EmptyState";
import FilterChip from "@/components/ui/forms/FilterChip";
import CategoryTabs from "@/components/ui/forms/CategoryTabs";
import FilterToggleRow from "@/components/ui/forms/FilterToggleRow";
import { useMyEventsFilters } from "@/store/myEventsFilters";
import { gregorianToJalali } from "@/app/utils/date";

import { Button, Divider, RangeCalendar, Spinner } from "@heroui/react";
import { CalendarDate } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import { SlidersHorizontal, Users, Crown, CalendarCheck } from "lucide-react";

// -------------------- Types --------------------
type BackendActivityItem = { id: string; name: string };
type ActivitiesApiResponse = {
  message: string;
  data: Record<ActivityCategory, BackendActivityItem[]>;
};

type Lifecycle = "UPCOMING" | "ENDED";
type LifeState = "NOT_STARTED" | "TAKING_PLACE" | "ENDED";

// Prefer the server-computed state; fall back to deriving it from start/end when a
// pre-rebuild backend omits it (endTime defaults to start + 3h, mirroring the server).
function effectiveState(ev: Event): LifeState {
  if (ev.state) return ev.state;
  const parse = (s?: string | null) => {
    if (!s) return null;
    const d = new Date(s.includes("T") ? s : s.replace(" ", "T"));
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  };
  const start = parse(ev.startTime);
  const end = parse(ev.endTime) ?? (start != null ? start + 3 * 3600 * 1000 : null);
  const now = Date.now();
  if (end != null && now >= end) return "ENDED";
  if (start != null && now >= start) return "TAKING_PLACE";
  return "NOT_STARTED";
}

// -------------------- Card --------------------
function MyEventCard({ ev }: { ev: Event }) {
  const state = effectiveState(ev);
  const isEnded = state === "ENDED";
  const isLive = state === "TAKING_PLACE";

  const [dateLabel, timeLabel] = useMemo(() => {
    const st = ev.startTime ?? "";
    if (!st) return ["", ""];
    const [d, t] = st.includes(" - ") ? st.split(" - ") : st.split(" ");
    return [d ? gregorianToJalali(d) : "", (t ?? "").slice(0, 5)];
  }, [ev.startTime]);

  const metaParts = [dateLabel, timeLabel].filter(Boolean).join(" • ");

  return (
    <Link
      href={`/events/${ev.id}`}
      className={`group flex w-full items-center gap-3 rounded-[20px] border border-line bg-surface p-3 shadow-[0_6px_18px_rgba(8,17,40,0.05)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(8,17,40,0.10)] ${
        isEnded ? "opacity-75" : ""
      }`}
    >
      {/* activity glyph */}
      <div
        className={`flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl bg-navy-900 ${
          isEnded ? "grayscale-[0.35]" : ""
        }`}
      >
        <ActivityIcon type={ev.activity?.id as never} className="h-6 w-6 text-gold-500" />
      </div>

      {/* middle */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-right">
        <span className="truncate text-[15px] font-semibold text-content">{ev.name}</span>

        {metaParts && (
          <span className="truncate text-xs text-content-muted">{metaParts}</span>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {ev.isHost && (
            <span className="inline-flex items-center gap-1 rounded-[8px] bg-secondary/15 px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
              <Crown className="h-3 w-3" />
              میزبان
            </span>
          )}

          {isLive && (
            <span className="inline-flex items-center gap-1 rounded-[8px] bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">
              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              در حال برگزاری
            </span>
          )}

          {isEnded && (
            <span className="inline-flex items-center gap-1 rounded-[8px] bg-content/10 px-2 py-0.5 text-[11px] font-semibold text-content-muted">
              پایان‌یافته
            </span>
          )}

          {ev.activity?.name && (
            <span className="truncate rounded-[8px] bg-haze px-2 py-0.5 text-[11px] font-medium text-content-muted">
              {ev.activity.name}
            </span>
          )}
        </div>
      </div>

      {/* capacity */}
      <span className="flex shrink-0 items-center gap-1.5 self-start text-xs text-content-muted">
        <span className="font-medium text-content">
          {ev.participantCount}/{ev.maxParticipants}
        </span>
        <Users className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}

// -------------------- Data hook (per tab) --------------------
type DateFilter = { from?: string; to?: string } | null;

type TabFilters = {
  lifecycle: Lifecycle;
  activities: string[];
  isHostOnly: boolean;
  dateFilter: DateFilter;
};

function useMyJoinedEvents(filters: TabFilters, active: boolean) {
  const LIMIT = 20;
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const cursorRef = useRef(0);
  const inFlightRef = useRef(false);

  const filterKey = useMemo(
    () =>
      JSON.stringify({
        lifecycle: filters.lifecycle,
        activities: filters.activities,
        isHostOnly: filters.isHostOnly,
        dateFilter: filters.dateFilter,
      }),
    [filters.lifecycle, filters.activities, filters.isHostOnly, filters.dateFilter]
  );

  const mapToEvent = (e: any): Event => ({
    id: e.id,
    name: e.name,
    activity: e.activity,
    startTime: e.startTime,
    endTime: e.endTime ?? null,
    state: e.state,
    hasEnded: e.hasEnded,
    participantCount: Number.isFinite(e.participantCount) ? e.participantCount : 0,
    maxParticipants: Number.isFinite(e.maxParticipants) ? e.maxParticipants : 0,
    isMember: e.isMember,
    isHost: e.isHost,
  });

  const fetchPage = useCallback(
    async (mode: "reset" | "more") => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        setError(null);
        if (mode === "reset") {
          setLoading(true);
          cursorRef.current = 0;
          setHasMore(true);
        } else {
          if (loadingMore || !hasMore) {
            inFlightRef.current = false;
            return;
          }
          setLoadingMore(true);
        }

        const filter: any = {
          is_member: true,
          excludePast: false,
          lifecycle: filters.lifecycle,
        };
        if (filters.isHostOnly) filter.is_host = true;
        if (filters.activities.length > 0) filter.activity = filters.activities;
        if (filters.dateFilter?.from) filter.dateFrom = filters.dateFilter.from;
        if (filters.dateFilter?.to) filter.dateTo = filters.dateFilter.to;

        const body = {
          filter,
          pagination: { cursor: cursorRef.current, limit: LIMIT },
          fields: [
            "id",
            "name",
            "activity",
            "startTime",
            "endTime",
            "state",
            "isHost",
            "isMember",
            "participantCount",
            "maxParticipants",
          ],
        };

        const res = await apiFetch("/events/search", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          setError("خطا در دریافت رویدادهای من");
          setHasMore(false);
          return;
        }

        const data: any[] = await res.json();
        const mapped = data.map(mapToEvent);

        setEvents((prev) => {
          if (mode === "reset") return mapped;
          const seen = new Set(prev.map((e) => e.id));
          return [...prev, ...mapped.filter((e) => !seen.has(e.id))];
        });

        cursorRef.current += LIMIT;
        if (mapped.length < LIMIT) setHasMore(false);
      } catch {
        setError("مشکلی در ارتباط با سرور پیش آمد");
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setLoadedOnce(true);
        inFlightRef.current = false;
      }
    },
    [
      filters.lifecycle,
      filters.isHostOnly,
      filters.activities,
      filters.dateFilter,
      hasMore,
      loadingMore,
    ]
  );

  // Fetch on filter change — but only once the tab has been shown (lazy).
  useEffect(() => {
    if (!active && !loadedOnce) return;
    fetchPage("reset");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, active]);

  const loadMore = useCallback(() => fetchPage("more"), [fetchPage]);
  return { events, loading, loadingMore, hasMore, error, loadMore, loadedOnce };
}

// -------------------- Tab list --------------------
function EventsTab({
  filters,
  active,
  emptyLabel,
}: {
  filters: TabFilters;
  active: boolean;
  emptyLabel: string;
}) {
  const { events, loading, loadingMore, hasMore, error, loadMore, loadedOnce } =
    useMyJoinedEvents(filters, active);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Safety net: split client-side too, so the tabs stay correct even against a
  // backend that doesn't yet honour filter.lifecycle. On the rebuilt backend the
  // server already filtered, so this is a no-op.
  const visible = useMemo(
    () =>
      events.filter((ev) =>
        filters.lifecycle === "ENDED"
          ? effectiveState(ev) === "ENDED"
          : effectiveState(ev) !== "ENDED"
      ),
    [events, filters.lifecycle]
  );

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !active) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { root: null, rootMargin: "600px 0px", threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, active]);

  if ((loading || !loadedOnce) && events.length === 0) {
    return (
      <div className="flex justify-center p-6">
        <Spinner color="warning" />
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="py-10">
        <EmptyState icon={<CalendarCheck className="h-7 w-7" />} title={emptyLabel} />
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((ev) => (
          <MyEventCard key={ev.id} ev={ev} />
        ))}
      </div>
      <div ref={sentinelRef} className="h-px" />
      <div className="flex justify-center p-4">
        {loadingMore ? <Spinner color="warning" /> : null}
        {!hasMore && visible.length > 6 ? (
          <span className="text-xs text-content-muted">به انتهای لیست رسیدید</span>
        ) : null}
      </div>
      {error ? <p className="p-3 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

// -------------------- Page --------------------
export default function MyEventsPage() {
  // applied filters + tab live in a module-level store so they PERSIST across
  // navigation (leaving /my-events and coming back keeps everything). Still fully
  // independent from the home map.
  const tab = useMyEventsFilters((s) => s.tab);
  const setTab = useMyEventsFilters((s) => s.setTab);
  const selectedActivities = useMyEventsFilters((s) => s.activities);
  const isHostOnly = useMyEventsFilters((s) => s.isHostOnly);
  const activeDateFilter = useMyEventsFilters((s) => s.dateFilter);
  const applyMyEvents = useMyEventsFilters((s) => s.apply);

  // filter sheet + draft (transient — no need to persist)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftIsHostOnly, setDraftIsHostOnly] = useState(false);
  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);
  // category tab is a browse scope for the activity chips (not an applied filter)
  const [filterTab, setFilterTab] = useState<ActivityCategory | "">("");

  const [activitiesByCategory, setActivitiesByCategory] =
    useState<Record<ActivityCategory, BackendActivityItem[]> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch("/activities");
        if (!res.ok) return;
        const json: ActivitiesApiResponse = await res.json();
        setActivitiesByCategory(json.data);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const grouped = useMemo(() => {
    const groups: Record<ActivityCategory, { id: string; label: string }[]> = {
      SPORTS: [],
      FUN: [],
      INTELLECTUAL: [],
    };
    if (!activitiesByCategory) return groups;
    (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) => {
      (activitiesByCategory[cat] ?? []).forEach((a) =>
        groups[cat].push({ id: a.id, label: a.name })
      );
    });
    return groups;
  }, [activitiesByCategory]);

  // activity chips shown for the current browse tab (همه = all categories)
  const tabActivities = useMemo(() => {
    if (!filterTab) return [...grouped.SPORTS, ...grouped.FUN, ...grouped.INTELLECTUAL];
    return grouped[filterTab];
  }, [filterTab, grouped]);

  const filtersFor = (lifecycle: Lifecycle): TabFilters => ({
    lifecycle,
    activities: selectedActivities,
    isHostOnly,
    dateFilter: activeDateFilter,
  });

  const activeFilterCount =
    selectedActivities.length + (isHostOnly ? 1 : 0) + (activeDateFilter ? 1 : 0);

  const openSheet = () => {
    setDraftActivities(selectedActivities);
    setDraftIsHostOnly(isHostOnly);
    setFilterTab("");
    if (activeDateFilter?.from && activeDateFilter?.to) {
      const f = new Date(activeDateFilter.from);
      const t = new Date(activeDateFilter.to);
      setDraftDateRange({
        start: new CalendarDate(f.getFullYear(), f.getMonth() + 1, f.getDate()),
        end: new CalendarDate(t.getFullYear(), t.getMonth() + 1, t.getDate()),
      });
    } else {
      setDraftDateRange(null);
    }
    setSheetOpen(true);
  };
  const applyFilters = () => {
    let dateFilter: DateFilter = null;
    if (draftDateRange?.start && draftDateRange?.end) {
      const from = new Date(
        draftDateRange.start.year,
        draftDateRange.start.month - 1,
        draftDateRange.start.day
      );
      const to = new Date(
        draftDateRange.end.year,
        draftDateRange.end.month - 1,
        draftDateRange.end.day,
        23,
        59,
        59
      );
      dateFilter = { from: from.toISOString(), to: to.toISOString() };
    }
    applyMyEvents({ activities: draftActivities, isHostOnly: draftIsHostOnly, dateFilter });
    setSheetOpen(false);
  };
  const clearFilters = () => {
    setDraftActivities([]);
    setDraftIsHostOnly(false);
    setFilterTab("");
    setDraftDateRange(null);
  };
  const toggleDraftActivity = (id: string) =>
    setDraftActivities((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  return (
    <main className="rtl flex min-h-dvh w-full flex-col bg-canvas text-right md:pr-60">
      <RehashAppBar
        variant="surface"
        sticky
        backHref="/"
        title="رویدادهای من"
        subtitle="رویدادهایی که میزبان یا عضو آن‌ها هستید"
        right={
          <Button
            isIconOnly
            radius="full"
            variant="solid"
            onPress={openSheet}
            className="relative bg-accent text-on-accent shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105"
            aria-label="فیلتر"
          >
            <SlidersHorizontal className="h-5 w-5" />
            {activeFilterCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-navy-900 px-1 text-[10px] font-bold text-white">
                {activeFilterCount.toLocaleString("fa-IR")}
              </span>
            )}
          </Button>
        }
      />

      {/* segmented tabs */}
      <div className="mx-auto w-full max-w-5xl px-4 pt-3">
        <div className="flex rounded-full border border-line bg-haze p-1">
          {(
            [
              ["UPCOMING", "پیش‌رو"],
              ["ENDED", "برگزارشده"],
            ] as [Lifecycle, string][]
          ).map(([key, label]) => {
            const isActive = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-surface text-content shadow-[0_2px_8px_rgba(8,17,40,0.10)]"
                    : "text-content-muted hover:text-content"
                }`}
                aria-pressed={isActive}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* tab bodies — both mounted; inactive is hidden so its data/scroll is preserved */}
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 md:pb-8">
        <div className={tab === "UPCOMING" ? "" : "hidden"}>
          <EventsTab
            filters={filtersFor("UPCOMING")}
            active={tab === "UPCOMING"}
            emptyLabel="رویداد پیش‌رویی ندارید."
          />
        </div>
        <div className={tab === "ENDED" ? "" : "hidden"}>
          <EventsTab
            filters={filtersFor("ENDED")}
            active={tab === "ENDED"}
            emptyLabel="هنوز رویداد برگزارشده‌ای ندارید."
          />
        </div>
      </div>

      {/* filter sheet */}
      <RehashBottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        contentClassName="!p-0 !overflow-hidden"
      >
        <div className="flex h-[75vh] flex-col text-right" dir="rtl">
          <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-heading text-content">فیلتر رویدادها</h2>
              <Button size="sm" variant="light" className="text-label" onPress={clearFilters}>
                حذف فیلترها
              </Button>
            </div>

            {/* activity type — tabs + chip grid (same control as the home filter) */}
            <section className="space-y-3">
              <h3 className="text-label font-semibold text-content">نوع فعالیت</h3>
              <CategoryTabs value={filterTab} onChange={setFilterTab} />
              <div className="flex flex-wrap gap-2">
                {!activitiesByCategory ? (
                  <span className="text-caption text-content-muted">
                    فهرست فعالیت‌ها بارگذاری نشد — اتصال را بررسی کنید.
                  </span>
                ) : tabActivities.length === 0 ? (
                  <span className="text-caption text-content-muted">موردی در این دسته نیست.</span>
                ) : (
                  tabActivities.map((opt) => (
                    <FilterChip
                      key={opt.id}
                      label={opt.label}
                      selected={draftActivities.includes(opt.id)}
                      onToggle={() => toggleDraftActivity(opt.id)}
                    />
                  ))
                )}
              </div>
            </section>

            <Divider className="bg-line" />

            {/* host-only */}
            <section className="space-y-2">
              <FilterToggleRow
                label="فقط میزبانی‌های من"
                desc="فقط رویدادهایی که میزبان‌شان هستم"
                on={draftIsHostOnly}
                onToggle={() => setDraftIsHostOnly((p) => !p)}
              />
            </section>

            <Divider className="bg-line" />

            {/* date range — same control as the home filter */}
            <section className="space-y-2">
              <h3 className="text-label font-semibold text-content">بازه زمانی</h3>
              <div className="flex justify-center">
                <I18nProvider locale="fa-IR-u-ca-persian">
                  <RangeCalendar
                    color="primary"
                    aria-label="بازه تاریخی"
                    value={draftDateRange}
                    onChange={setDraftDateRange}
                  />
                </I18nProvider>
              </div>
              {draftDateRange && (
                <Button
                  size="sm"
                  variant="light"
                  className="text-label"
                  onPress={() => setDraftDateRange(null)}
                >
                  حذف بازه زمانی
                </Button>
              )}
            </section>
          </div>

          <div className="shrink-0 border-t border-line bg-elevated px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            <div className="flex gap-3">
              <Button fullWidth variant="flat" onPress={() => setSheetOpen(false)}>
                بستن
              </Button>
              <Button
                fullWidth
                onPress={applyFilters}
                className="bg-accent font-semibold text-on-accent shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105"
              >
                اعمال فیلتر
              </Button>
            </div>
          </div>
        </div>
      </RehashBottomSheet>
    </main>
  );
}
