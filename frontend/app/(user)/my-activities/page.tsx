// app/(user)/my-activities/page.tsx
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { apiFetch } from "@/lib/api";
import type { ActivityCategory, MemberFilter, Event } from "@/types/event";

import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashButton from "@/components/ui/buttons/RehashButton";

import {
  Button,
  Chip,
  Divider,
  RangeCalendar,
  Spacer,
  Spinner,
  ScrollShadow,
} from "@heroui/react";

import { I18nProvider } from "@react-aria/i18n";
import { CalendarDate } from "@internationalized/date";
import { SlidersHorizontal, MapPin } from "lucide-react";

import ActivityCard from "@/components/ui/cards/RehashEventCard";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

// -------------------- Types --------------------
type BackendActivityItem = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type ActivitiesApiResponse = {
  message: string;
  data: Record<ActivityCategory, BackendActivityItem[]>;
};

// still used only for UI state (RangeCalendar), but NOT used in requests / filtering
type DateFilter = null | { from?: string; to?: string };

type MyActivitiesDynamicProps = {
  selectedActivities: string[];
  selectedType?: ActivityCategory | "" | undefined;
  excludePast: boolean;

  // kept for UI compatibility but ignored for request/filtering (per your request)
  activeDateFilter: DateFilter;

  limit?: number;
};

// -------------------- NearActivitiesList (same style) --------------------
function NearActivitiesList({ activities }: { activities: Event[] }) {
  const [activeId, setActiveId] = React.useState<string | null>(
    activities[0]?.id ?? null
  );

  const cardRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("data-id");
          if (entry.isIntersecting && id) setActiveId(id);
        });
      },
      { threshold: 0.65 }
    );

    Object.values(cardRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  if (activities.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-10">
        <div className="w-14 h-14 rounded-2xl bg-content/5 flex items-center justify-center">
          <MapPin className="w-7 h-7 text-content-muted" />
        </div>
        <p className="text-content-muted text-sm">
          فعالیـتی در لیست شما پیدا نشد.
        </p>
      </div>
    );
  }

  return (
    <ScrollShadow hideScrollBar className="flex-1 space-y-4">
      {activities.map((activity) => (
        <div
          key={activity.id}
          ref={(el) => {
            cardRefs.current[activity.id] = el;
          }}
          data-id={activity.id}
        >
          <ActivityCard activity={activity as any} showActionButton={false} />
        </div>
      ))}
    </ScrollShadow>
  );
}

// -------------------- Hook: joined infinite events --------------------
function useMyJoinedInfiniteEvents(props: MyActivitiesDynamicProps) {
  const limit = props.limit ?? 20;

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cursorRef = useRef<number>(0);

  // prevents double fire from IntersectionObserver / fast scroll
  const inFlightRef = useRef(false);

  const filterKey = useMemo(() => {
    return JSON.stringify({
      selectedActivities: props.selectedActivities,
      selectedType: props.selectedType ?? "",
      excludePast: props.excludePast,
      limit,
      // activeDateFilter intentionally NOT included because you said no time logic
    });
  }, [props.selectedActivities, props.selectedType, props.excludePast, limit]);

  const mapToEvent = (e: any): Event | null => {
    // keep your location requirement as-is
    // if (
    //   !e?.location ||
    //   typeof e.location.lat !== "number" ||
    //   typeof e.location.long !== "number"
    // ) {
    //   return null;
    // }

    return {
      id: e.id,
      name: e.name,
      description: e.description ?? null,
      activity: e.activity,
      // location: {
      //   lat: e.location.lat,
      //   long: e.location.long,
      //   distance: e.location.distance,
      // },

      // keep startTime in object (card might use it), but we do NOTHING with time here
      startTime: e.startTime,

      participantCount: Number.isFinite(e.participantCount)
        ? e.participantCount
        : 0,
      maxParticipants: Number.isFinite(e.maxParticipants)
        ? e.maxParticipants
        : 0,

      isMember: e.isMember,
      isHost: e.isHost ,

      category: e.category ?? undefined,
      icon: e.icon ?? undefined,
    } as Event;
  };

  const mergeUniqueById = (prev: Event[], next: Event[]) => {
    const m = new Map<string, Event>();
    for (const e of prev) m.set(e.id, e);
    for (const e of next) m.set(e.id, e); // overwrite with newest payload
    return Array.from(m.values());
  };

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
          if (loadingMore || !hasMore) return;
          setLoadingMore(true);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const body: any = {
          filter: {},
          pagination: { cursor: cursorRef.current, limit },
          fields: [
            "id",
            "name",
            "description",
            "activity",
            // "location",
            "startTime",
            "isMember",
            "is_host",
            "participantCount",
            "maxParticipants",
          ],
        };

        // ✅ MyActivities: only joined events
        body.filter.is_member = true;

        // keep existing filter (not time-based)
        body.filter.excludePast = props.excludePast;

        if (props.selectedActivities.length > 0) {
          body.filter.activity = props.selectedActivities;
        }

        if (props.selectedType) {
          body.filter.type = props.selectedType;
        }

        // ❌ NO dateFrom/dateTo sent (per your request)
        // ❌ NO front filtering by startTime

        // location (if your backend needs it)
        // body.location = { lat: 35.72, long: 51.4, dist: 5000 };

        const res = await apiFetch("/events/search", {
          method: "POST",
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const t = await res.text();
          console.error("My joined events search failed:", res.status, t);
          setError("خطا در دریافت فعالیت‌های من");
          setHasMore(false);
          return;
        }

        const data: any[] = await res.json();

        // map + drop invalid ones
        const mapped = data.map(mapToEvent).filter(Boolean) as Event[];

        if (mode === "reset") {
          // also dedupe within first page just in case
          const unique = mergeUniqueById([], mapped);
          setEvents(unique);

          cursorRef.current += limit;
          if (mapped.length < limit) setHasMore(false);
          return;
        }

        // mode === "more"
        setEvents((prev) => {
          const merged = mergeUniqueById(prev, mapped);
          const added = merged.length - prev.length;

          // If backend is repeating the same items, stop infinite requests
          if (added === 0) setHasMore(false);

          return merged;
        });

        cursorRef.current += limit;

        // If backend returned fewer than limit, likely end
        if (mapped.length < limit) setHasMore(false);
      } catch (e) {
        console.error(e);
        setError("مشکلی در ارتباط با سرور پیش آمد");
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        inFlightRef.current = false;
      }
    },
    [
      props.excludePast,
      props.selectedActivities,
      props.selectedType,
      limit,
      hasMore,
      loadingMore,
    ]
  );

  useEffect(() => {
    fetchPage("reset");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  const loadMore = useCallback(() => fetchPage("more"), [fetchPage]);
  const refresh = useCallback(() => fetchPage("reset"), [fetchPage]);

  return { events, loading, loadingMore, hasMore, error, loadMore, refresh };
}

// -------------------- Dynamic list (infinite) --------------------
function MyActivitiesDynamic(props: MyActivitiesDynamicProps) {
  const { events, loading, loadingMore, hasMore, error, loadMore } =
    useMyJoinedInfiniteEvents(props);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { root: null, rootMargin: "600px 0px", threshold: 0.01 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  return (
    <div>
      {loading && events.length === 0 ? (
        <div className="flex justify-center p-4">
          <Spinner color="warning" />
        </div>
      ) : (
        <NearActivitiesList activities={events} />
      )}

      <div ref={sentinelRef} className="h-px" />

      <div className="flex justify-center p-4">
        {loadingMore ? <Spinner color="warning" /> : null}
      </div>

      {error ? (
        <div className="p-3">
          <p className="text-sm text-danger">{error}</p>
        </div>
      ) : null}
    </div>
  );
}

// -------------------- Page --------------------
export default function MyActivitiesPage() {
  const [activitiesByCategory, setActivitiesByCategory] = useState<Record<
    ActivityCategory,
    BackendActivityItem[]
  > | null>(null);

  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityCategory | "">("");
  const [excludePast, setExcludePast] = useState<boolean>(true);

  // still kept if you need it elsewhere, but not used for requests
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("MEMBER");

  // kept for UI only
  const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>(null);

  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftType, setDraftType] = useState<ActivityCategory | "">("");
  const [draftExcludePast, setDraftExcludePast] = useState<boolean>(true);
  const [draftMemberFilter, setDraftMemberFilter] =
    useState<MemberFilter>("MEMBER");
  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);
  const [draftIsHostOnly, setDraftIsHostOnly] = useState<boolean>(false);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const res = await apiFetch("/activities");
        if (!res.ok) {
          const t = await res.text();
          console.error("Activities fetch failed:", res.status, t);
          return;
        }
        const json: ActivitiesApiResponse = await res.json();
        setActivitiesByCategory(json.data);
      } catch (err) {
        console.error("Error calling /activities:", err);
      }
    };

    fetchActivities();
  }, []);

  const groupedActivities = useMemo(() => {
    const groups: Record<ActivityCategory, { id: string; label: string }[]> = {
      SPORTS: [],
      FUN: [],
      INTELLECTUAL: [],
    };

    if (!activitiesByCategory) return groups;

    (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) => {
      const list = activitiesByCategory[cat] ?? [];
      list.forEach((a) => groups[cat].push({ id: a.id, label: a.name }));
    });

    return groups;
  }, [activitiesByCategory]);

  const toggleDraftActivity = (id: string) => {
    setDraftActivities((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openFilterSheet = () => {
    setDraftActivities(selectedActivities);
    setDraftType(selectedType);
    setDraftExcludePast(excludePast);
    setDraftMemberFilter(memberFilter);

    // we keep the calendar UI, but it won't affect results (no time logic)
    if (activeDateFilter?.from || activeDateFilter?.to) {
      const from = activeDateFilter.from
        ? new Date(activeDateFilter.from)
        : null;
      const to = activeDateFilter.to ? new Date(activeDateFilter.to) : null;

      const start = from
        ? new CalendarDate(
            from.getFullYear(),
            from.getMonth() + 1,
            from.getDate()
          )
        : null;
      const end = to
        ? new CalendarDate(to.getFullYear(), to.getMonth() + 1, to.getDate())
        : null;

      if (start && end) setDraftDateRange({ start, end });
      else if (start && !end) setDraftDateRange({ start, end: start });
      else setDraftDateRange(null);
    } else {
      setDraftDateRange(null);
    }

    setIsFilterSheetOpen(true);
  };

  const handleClearFilters = () => {
    setDraftActivities([]);
    setDraftType("");
    setDraftExcludePast(true);
    setDraftMemberFilter("MEMBER");
    setDraftDateRange(null);

    // also clear UI state
    setActiveDateFilter(null);
  };

  const handleApplyFilters = () => {
    setSelectedActivities(draftActivities);
    setSelectedType(draftType);
    setExcludePast(draftExcludePast);

    // joined page => force MEMBER
    setMemberFilter("MEMBER");

    // ❌ do NOT setActiveDateFilter from calendar (no time logic)
    // but we can keep it cleared so it doesn't carry around:
    setActiveDateFilter(null);

    setIsFilterSheetOpen(false);
  };

  return (
    <main className="rtl text-right w-full min-h-dvh flex flex-col bg-canvas md:pr-60">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-line">
        <RehashBackLink href="/" />

        <div>
          <h1 className="text-base font-semibold text-content">فعالیت‌های من</h1>
          <p className="text-[11px] text-content-muted">
            رویدادهایی که عضو آن‌ها هستید
          </p>
        </div>

        <Button
          isIconOnly
          radius="full"
          variant="solid"
          onPress={openFilterSheet}
          className="bg-accent text-on-accent shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105"
          aria-label="فیلتر"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </Button>
      </div>

      <Spacer y={2} />

      {/* List */}
      <div className="flex-1 px-4 pb-28 md:pb-8">
        <MyActivitiesDynamic
          selectedActivities={selectedActivities}
          selectedType={selectedType}
          excludePast={excludePast}
          activeDateFilter={activeDateFilter} // kept but ignored by hook
          limit={20}
        />
      </div>

      {/* Filter BottomSheet */}
      <RehashBottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
      >
        <div className="rtl text-right flex flex-col h-[80vh]">
          <div className="flex-1 overflow-y-auto px-4 pt-4 pb-20">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold text-content">
                فیلتر فعالیت‌های من
              </h2>
              <Button
                size="sm"
                variant="light"
                className="text-xs text-navy-700 dark:text-gold-400 font-semibold hover:opacity-80"
                onPress={handleClearFilters}
              >
                حذف همه فیلترها
              </Button>
            </div>

            <Divider className="my-3 bg-line" />

            {/* Date range (UI only) */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-content">بازه زمانی</h3>
              <p className="text-[11px] text-content-muted">
                (فقط برای نمایش است و روی لیست اثر ندارد)
              </p>
              <div className="flex justify-center">
                <I18nProvider locale="fa-IR-u-ca-persian">
                  <RangeCalendar
                    color="warning"
                    aria-label="بازه تاریخی رویدادها"
                    value={draftDateRange}
                    onChange={setDraftDateRange}
                  />
                </I18nProvider>
              </div>
              <RehashButton
                className="shadow-sm"
                customColor="white"
                onPress={() => setDraftDateRange(null)}
                text="حذف بازه زمانی"
              />
            </section>

            <Divider className="my-3 bg-line" />

            {/* ✅ isHost (مثل پنهان کردن گذشته) */}
            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold text-content">
                    فقط میزبان‌ها
                  </span>
                  <span className="text-[11px] text-content-muted">
                    فقط رویدادهایی را نشان بده که من میزبان‌شان هستم.
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={draftIsHostOnly ? "solid" : "flat"}
                  color={draftIsHostOnly ? "warning" : "default"}
                  onPress={() => {
                    setDraftIsHostOnly((p) => !p);
                    // Sync سریع: اگر روشن شد، "عضو نیستم" را حذف کن
                    if (!draftIsHostOnly && draftMemberFilter === "NOT_MEMBER") {
                      setDraftMemberFilter("MEMBER");
                    }
                  }}
                >
                  {draftIsHostOnly ? "فعال" : "غیرفعال"}
                </Button>
              </div>
            </section>
            <Divider className="my-3 bg-line" />

            {/* excludePast */}
            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold text-content">
                    پنهان کردن گذشته
                  </span>
                  <span className="text-[11px] text-content-muted">
                    رویدادهایی که زمان شروع‌شان گذشته را نمایش نده.
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={draftExcludePast ? "solid" : "flat"}
                  color={draftExcludePast ? "warning" : "default"}
                  onPress={() => setDraftExcludePast((p) => !p)}
                >
                  {draftExcludePast ? "فعال" : "غیرفعال"}
                </Button>
              </div>
            </section>

            <Divider className="my-3 bg-line" />

            {/* Activities chips */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-content">
                نوع فعالیت‌ها
              </h3>

              {groupedActivities.SPORTS.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-content-muted">
                    ورزشی
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.SPORTS.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "success" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}

              {groupedActivities.FUN.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-content-muted">
                    تفریحی
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.FUN.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "warning" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}

              {groupedActivities.INTELLECTUAL.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-content-muted">
                    فکری / آموزشی
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.INTELLECTUAL.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "primary" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Footer */}
          <div className="fixed right-0 left-0 bottom-0 bg-elevated border-t border-line p-4">
            <div className="flex gap-3">
              <Button
                fullWidth
                variant="flat"
                onPress={() => setIsFilterSheetOpen(false)}
              >
                بستن
              </Button>
              <Button
                fullWidth
                onPress={handleApplyFilters}
                className="bg-accent text-on-accent font-semibold shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105"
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
