// app/SideBar/MyActivities/page.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { ActivityCategory, MemberFilter, Event } from "@/types/event";

import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import RehashButton from "@/components/ui/buttons/RehashButton";

import {
  Button,
  Chip,
  Divider,
  Radio,
  RadioGroup,
  RangeCalendar,
  Spacer,
  Spinner,
  ScrollShadow,
} from "@heroui/react";

import { I18nProvider } from "@react-aria/i18n";
import { CalendarDate } from "@internationalized/date";
import { SlidersHorizontal } from "lucide-react";

import ActivityCard from "@/components/ui/cards/RehashEventCard";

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

type DateFilter = null | { from?: string; to?: string };

type MyActivitiesDynamicProps = {
  // اگر بک‌اند برای /events/search location می‌خواهد این را پاس بده
  // location?: { lat: number; long: number; dist: number };

  selectedActivities: string[];
  selectedType?: ActivityCategory | "" | undefined;
  excludePast: boolean;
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
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center">
        <div className="text-5xl opacity-30">📍</div>
        <p className="text-gray-600 text-sm">فعالیـتی در لیست شما پیدا نشد.</p>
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
          className="border shadow-2xs border-gray-200 rounded-xl"
        >
          <ActivityCard activity={activity as any} />
        </div>
      ))}
    </ScrollShadow>
  );
}

// -------------------- Hook: joined infinite events (inside same file) --------------------
function useMyJoinedInfiniteEvents(props: MyActivitiesDynamicProps) {
  const limit = props.limit ?? 20;

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cursorRef = useRef<number>(0);

  const filterKey = useMemo(() => {
    return JSON.stringify({
      selectedActivities: props.selectedActivities,
      selectedType: props.selectedType ?? "",
      excludePast: props.excludePast,
      activeDateFilter: props.activeDateFilter,
      limit,
    });
  }, [
    props.selectedActivities,
    props.selectedType,
    props.excludePast,
    props.activeDateFilter,
    limit,
  ]);

  const mapToEvent = (e: any): Event | null => {
    if (
      !e?.location ||
      typeof e.location.lat !== "number" ||
      typeof e.location.long !== "number"
    ) {
      return null;
    }

    return {
      id: e.id,
      name: e.name,
      description: e.description ?? null,
      activity: e.activity,
      location: {
        lat: e.location.lat,
        long: e.location.long,
        distance: e.location.distance,
      },
      startTime: e.startTime,

      participantCount: Number.isFinite(e.participantCount)
        ? e.participantCount
        : 0,
      maxParticipants: Number.isFinite(e.maxParticipants)
        ? e.maxParticipants
        : 0,

      isMember: !!(e.isMember ?? true),
      isHost: !!(e.isHost ?? e.is_host),

      category: e.category ?? undefined,
      icon: e.icon ?? undefined,
    } as Event;
  };

  const fetchPage = useCallback(
    async (mode: "reset" | "more") => {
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
            "location",
            "startTime",
            "isMember",
            "is_host",
            "participantCount",
            "maxParticipants",
          ],
        };

        // ✅ صفحه "فعالیت‌های من" => فقط عضوها
        body.filter.is_member = true;

        // same filters like map
        body.filter.excludePast = props.excludePast;

        if (props.selectedActivities.length > 0) {
          body.filter.activity = props.selectedActivities;
        }

        if (props.selectedType) {
          body.filter.type = props.selectedType;
        }

        if (props.activeDateFilter?.from) body.filter.dateFrom = props.activeDateFilter.from;
        if (props.activeDateFilter?.to) body.filter.dateTo = props.activeDateFilter.to;

        // اگر بک‌اند location می‌خواهد، اینجا اضافه کن:
        body.location = { lat: 35.72, long: 51.4, dist: 5000 };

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

        // extra front filtering like map
        let filtered = data;
        if (props.activeDateFilter?.from || props.activeDateFilter?.to) {
          const fromTime = props.activeDateFilter.from
            ? new Date(props.activeDateFilter.from).getTime()
            : undefined;
          const toTime = props.activeDateFilter.to
            ? new Date(props.activeDateFilter.to).getTime()
            : undefined;

          filtered = data.filter((x) => {
            if (!x?.startTime) return false;
            const t = new Date(x.startTime).getTime();
            if (fromTime !== undefined && t < fromTime) return false;
            if (toTime !== undefined && t > toTime) return false;
            return true;
          });
        }

        const mapped = filtered.map(mapToEvent).filter(Boolean) as Event[];

        setEvents((prev) => (mode === "reset" ? mapped : [...prev, ...mapped]));

        cursorRef.current += limit;
        if (mapped.length < limit) setHasMore(false);
      } catch (e) {
        console.error(e);
        setError("مشکلی در ارتباط با سرور پیش آمد");
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      props.excludePast,
      props.selectedActivities,
      props.selectedType,
      props.activeDateFilter,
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
        <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
          <Spinner />
        </div>
      ) : (
        <NearActivitiesList activities={events} />
      )}

      <div ref={sentinelRef} style={{ height: 1 }} />

      <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
        {loadingMore ? (
          <Spinner />
        ) : !hasMore ? (
          <span>مورد دیگری وجود ندارد</span>
        ) : null}
      </div>

      {error ? (
        <div style={{ padding: 12 }}>
          <div style={{ color: "var(--danger, #c00)" }}>{error}</div>
        </div>
      ) : null}
    </div>
  );
}

// -------------------- Page --------------------
export default function MyActivitiesPage() {
  // activities from backend (same as map)
  const [activitiesByCategory, setActivitiesByCategory] = useState<Record<
    ActivityCategory,
    BackendActivityItem[]
  > | null>(null);

  // applied filters
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityCategory | "">("");
  const [excludePast, setExcludePast] = useState<boolean>(true);

  // joined page => MEMBER always
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("MEMBER");

  const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>(null);

  // draft filters
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftType, setDraftType] = useState<ActivityCategory | "">("");
  const [draftExcludePast, setDraftExcludePast] = useState<boolean>(true);
  const [draftMemberFilter, setDraftMemberFilter] =
    useState<MemberFilter>("MEMBER");
  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);

  // fetch /activities once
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

    if (activeDateFilter?.from || activeDateFilter?.to) {
      const from = activeDateFilter.from ? new Date(activeDateFilter.from) : null;
      const to = activeDateFilter.to ? new Date(activeDateFilter.to) : null;

      const start = from
        ? new CalendarDate(from.getFullYear(), from.getMonth() + 1, from.getDate())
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
  };

  const handleApplyFilters = () => {
    setSelectedActivities(draftActivities);
    setSelectedType(draftType);
    setExcludePast(draftExcludePast);

    // joined page => force MEMBER
    setMemberFilter("MEMBER");

    if (draftDateRange?.start && draftDateRange?.end) {
      const fromDate = new Date(
        draftDateRange.start.year,
        draftDateRange.start.month - 1,
        draftDateRange.start.day,
        0, 0, 0, 0
      );

      const toDate = new Date(
        draftDateRange.end.year,
        draftDateRange.end.month - 1,
        draftDateRange.end.day,
        23, 59, 59, 999
      );

      setActiveDateFilter({
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
      });
    } else {
      setActiveDateFilter(null);
    }

    setIsFilterSheetOpen(false);
  };

  return (
    <main className="rtl text-right w-full h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div>
          <h1 className="text-base font-semibold">فعالیت‌های من</h1>
          <p className="text-[11px] text-gray-500">
            رویدادهایی که عضو آن‌ها هستید
          </p>
        </div>

        <Button
          isIconOnly
          radius="full"
          variant="solid"
          color="success"
          onPress={openFilterSheet}
          className="shadow-lg"
          aria-label="فیلتر"
        >
          <SlidersHorizontal className="w-5 h-5 text-white" />
        </Button>
      </div>

      <Spacer y={2} />

      {/* List */}
      <div className="flex-1 px-4 pb-6">
        <MyActivitiesDynamic
          selectedActivities={selectedActivities}
          selectedType={selectedType}
          excludePast={excludePast}
          activeDateFilter={activeDateFilter}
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
              <h2 className="text-base font-semibold">فیلتر فعالیت‌های من</h2>
              <Button
                size="sm"
                variant="light"
                className="text-xs"
                onPress={handleClearFilters}
              >
                حذف همه فیلترها
              </Button>
            </div>

            <Divider className="my-3" />

            {/* Date range */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">بازه زمانی</h3>
              <p className="text-[11px] text-gray-500">
                بازه تاریخی مورد نظر برای زمان شروع رویدادها را انتخاب کن.
              </p>
              <div className="flex justify-center">
                <I18nProvider locale="fa-IR-u-ca-persian">
                  <RangeCalendar
                    color="success"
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

            <Divider className="my-3" />

            {/* Membership locked */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">عضویت</h3>
              <p className="text-[11px] text-gray-500">
                این صفحه فقط رویدادهایی را نشان می‌دهد که عضو آن‌ها هستید.
              </p>
              <div className="p-4 rounded-xl border border-gray-300">
                <RadioGroup
                  color="success"
                  orientation="horizontal"
                  value={draftMemberFilter}
                  onValueChange={(v) => setDraftMemberFilter(v as MemberFilter)}
                >
                  <Radio value="MEMBER">عضو هستم</Radio>
                </RadioGroup>
              </div>
            </section>

            <Divider className="my-3" />

            {/* excludePast */}
            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold">پنهان کردن گذشته</span>
                  <span className="text-[11px] text-gray-500">
                    رویدادهایی که زمان شروع‌شان گذشته را نمایش نده.
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={draftExcludePast ? "solid" : "flat"}
                  color={draftExcludePast ? "success" : "default"}
                  onPress={() => setDraftExcludePast((p) => !p)}
                >
                  {draftExcludePast ? "فعال" : "غیرفعال"}
                </Button>
              </div>
            </section>

            <Divider className="my-3" />

            {/* Activities chips */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">نوع فعالیت‌ها</h3>

              {groupedActivities.SPORTS.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-gray-600">ورزشی</h4>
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
                  <h4 className="text-xs font-semibold text-gray-600">تفریحی</h4>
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
                  <h4 className="text-xs font-semibold text-gray-600">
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
          <div className="fixed right-0 left-0 bottom-0 bg-white border-t border-gray-200 p-4">
            <div className="flex gap-3">
              <Button
                fullWidth
                variant="flat"
                onPress={() => setIsFilterSheetOpen(false)}
              >
                بستن
              </Button>
              <Button color="success" fullWidth onPress={handleApplyFilters}>
                اعمال فیلتر
              </Button>
            </div>
          </div>
        </div>
      </RehashBottomSheet>
    </main>
  );
}
