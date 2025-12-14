// app/components/MapClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import type { MouseEvent as ReactMouseEvent } from "react";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import EventWrapper from "../ui/cards/EventCardWrapper";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import { ActivityIcon } from "@/components/ui/icons/Icons";

import {
  Button,
  Chip,
  Select,
  SelectItem,
  RangeCalendar,
  Divider,
  RadioGroup,
  Radio,
} from "@heroui/react";
import { SlidersHorizontal } from "lucide-react";
import { CalendarDate } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";

// دسته‌بندی اصلی فعالیت‌ها
type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL" | "OTHER";

// مدل واحد Event در فرانت
type Event = {
  id: string;
  name: string;
  description?: string | null;
  activity?: string;
  location: {
    lat: number;
    long: number;
    distance?: number;
  };
  startTime?: string;
  category: ActivityCategory;
  isMember?: boolean;
  is_host?: boolean;
};

const INITIAL_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

// 🔹 مپ activityId → دسته‌بندی
const ACTIVITY_ID_TO_CATEGORY: Record<string, ActivityCategory> = {
  // SPORTS
  football: "SPORTS",
  futsal: "SPORTS",
  volleyball: "SPORTS",
  basketball: "SPORTS",
  badminton: "SPORTS",
  tennis: "SPORTS",
  pingpong: "SPORTS",
  running: "SPORTS",
  hiking: "SPORTS",
  cycling: "SPORTS",
  swimming: "SPORTS",
  crossfit: "SPORTS",
  gymnastics: "SPORTS",

  // FUN
  coffee: "FUN",
  cafe_hangout: "FUN",
  friendly_gathering: "FUN",
  park_walk: "FUN",
  friendly_walk: "FUN",
  cinema: "FUN",
  restaurant: "FUN",
  mafia: "FUN",
  picnic: "FUN",
  group_meal: "FUN",

  // INTELLECTUAL
  reading: "INTELLECTUAL",
  group_study: "INTELLECTUAL",
  chess: "INTELLECTUAL",
  puzzles: "INTELLECTUAL",
  study_planning: "INTELLECTUAL",
  discussion: "INTELLECTUAL",
};

const getCategoryForActivityId = (id?: string): ActivityCategory => {
  if (!id) return "OTHER";
  return ACTIVITY_ID_TO_CATEGORY[id] ?? "OTHER";
};

// لیست فعالیت‌ها برای UI فیلتر (بر اساس همان map)
const ACTIVITY_FILTER_OPTIONS = Object.keys(ACTIVITY_ID_TO_CATEGORY).map(
  (id) => ({
    id,
    label: id,
  })
);

// 🔹 داینامیک کردن dist بر اساس zoom
const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09;
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15;
  if (zoom >= 10) return 0.4;
  return 5;
};

type DateFilter = {
  from?: string;
  to?: string;
} | null;

// ✅ فیلتر عضویت سه‌حالته
type MemberFilter = "ALL" | "MEMBER" | "NOT_MEMBER";

export default function MapClient() {
  useEffect(() => {
    if (
      maplibregl.getRTLTextPluginStatus &&
      maplibregl.getRTLTextPluginStatus() === "unavailable"
    ) {
      maplibregl.setRTLTextPlugin(
        "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.js",
        true
      );
    }
  }, []);

  const [events, setEvents] = useState<Event[]>([]);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // آخرین مرکز مپ
  const [currentCenter, setCurrentCenter] = useState({
    lat: INITIAL_VIEW_STATE.latitude,
    lng: INITIAL_VIEW_STATE.longitude,
    zoom: INITIAL_VIEW_STATE.zoom,
  });

  // ------------------ فیلترهای اعمال‌شده (applied) ------------------
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityCategory | "">("");
  const [excludePast, setExcludePast] = useState<boolean>(true);

  // ✅ سه‌حالته
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("ALL");

  const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>(null);

  // ------------------ فیلترهای در حال ویرایش در BottomSheet (draft) ------------------
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftType, setDraftType] = useState<ActivityCategory | "">("");
  const [draftExcludePast, setDraftExcludePast] = useState<boolean>(true);

  // ✅ سه‌حالته
  const [draftMemberFilter, setDraftMemberFilter] =
    useState<MemberFilter>("ALL");

  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);

  // فقط برای debug
  const { accessToken } = useAuthStore.getState();
  console.log("accessToken", accessToken);

  // گروه‌بندی اکتیویتی‌ها برای UI باکس‌ها
  const groupedActivities = useMemo(() => {
    const groups: Record<ActivityCategory, { id: string; label: string }[]> = {
      SPORTS: [],
      FUN: [],
      INTELLECTUAL: [],
      OTHER: [],
    };

    ACTIVITY_FILTER_OPTIONS.forEach((opt) => {
      const cat = getCategoryForActivityId(opt.id);
      groups[cat].push(opt);
    });

    return groups;
  }, []);

  // 🛰️ تابع fetch از backend
  const fetchEvents = async (lat: number, lng: number, dist: number) => {
    try {
      setIsLoadingEvents(true);
      setEventsError(null);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const body: any = {
        location: {
          lat,
          long: lng,
          dist,
        },
        filter: {},
        pagination: {
          cursor: 0,
          limit: 100,
        },
        fields: [
          "id",
          "name",
          "description",
          "activity",
          "location",
          "startTime",
          "isMember",
          "is_host",
        ],
      };

      // 🔹 excludePast
      body.filter.excludePast = excludePast;

      // 🔹 فیلتر activity[]
      if (selectedActivities.length > 0) {
        body.filter.activity = selectedActivities;
      }

      // 🔹 فیلتر type
      if (selectedType) {
        body.filter.type = selectedType;
      }

      // ✅ فیلتر عضویت (سه‌حالته)
      // - ALL  => اصلاً چیزی نفرست
      // - MEMBER => is_member = true
      // - NOT_MEMBER => is_member = false
      if (memberFilter !== "ALL") {
        body.filter.is_member = memberFilter === "MEMBER";
      }

      // 🔹 فیلتر زمانی
      if (activeDateFilter?.from) {
        body.filter.dateFrom = activeDateFilter.from;
      }
      if (activeDateFilter?.to) {
        body.filter.dateTo = activeDateFilter.to;
      }

      const response = await apiFetch(`/events/search`, {
        method: "POST",
        body: JSON.stringify(body),
      });

      console.log("response", response);
      if (!response.ok) {
        const text = await response.text();
        console.error("Events search failed:", response.status, text);
        setEventsError("خطا در دریافت ایونت‌ها");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let data: any[] = await response.json();
      console.log("raw data", data);

      // اطمینان دوبل روی startTime در فرانت
      if (activeDateFilter?.from || activeDateFilter?.to) {
        const fromTime = activeDateFilter.from
          ? new Date(activeDateFilter.from).getTime()
          : undefined;
        const toTime = activeDateFilter.to
          ? new Date(activeDateFilter.to).getTime()
          : undefined;

        data = data.filter((e) => {
          if (!e.startTime) return false;
          const t = new Date(e.startTime).getTime();
          if (fromTime !== undefined && t < fromTime) return false;
          if (toTime !== undefined && t > toTime) return false;
          return true;
        });
      }

      const mapped: Event[] = data
        .filter(
          (e) =>
            e.location &&
            typeof e.location.lat === "number" &&
            typeof e.location.long === "number"
        )
        .map((e) => ({
          id: e.id,
          name: e.name,
          description: e.description ?? undefined,
          activity: e.activity,
          location: {
            lat: e.location.lat,
            long: e.location.long,
            distance: e.location.distance,
          },
          startTime: e.startTime,
          isMember: e.isMember,
          is_host: e.is_host,
          category: getCategoryForActivityId(e.activity),
        }));

      setEvents(mapped);
    } catch (err) {
      console.error("Error calling /events/search:", err);
      setEventsError("مشکلی در ارتباط با سرور پیش آمد");
    } finally {
      setIsLoadingEvents(false);
    }
  };

  // 🟢 هر وقت مرکز مپ یا فیلترهای اعمال‌شده عوض شدند → fetch جدید
  useEffect(() => {
    const dist = getDistForZoom(currentCenter.zoom);
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentCenter,
    selectedActivities,
    selectedType,
    excludePast,
    memberFilter, // ✅ جایگزین onlyMemberEvents
    activeDateFilter,
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMapMoveEnd = (event: any) => {
    const { longitude, latitude, zoom } = event.viewState;
    console.log("MoveEnd:", latitude, longitude, zoom);

    setCurrentCenter({ lat: latitude, lng: longitude, zoom });
  };

  const handleMarkerClick = (
    e: ReactMouseEvent<HTMLDivElement>,
    event: Event
  ) => {
    e.stopPropagation();
    setActiveEventId(event.id);
  };

  const openFilterSheet = () => {
    // sync applied → draft
    setDraftActivities(selectedActivities);
    setDraftType(selectedType);
    setDraftExcludePast(excludePast);

    // ✅ sync سه‌حالته
    setDraftMemberFilter(memberFilter);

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

      if (start && end) {
        setDraftDateRange({ start, end });
      } else if (start && !end) {
        setDraftDateRange({ start, end: start });
      } else {
        setDraftDateRange(null);
      }
    } else {
      setDraftDateRange(null);
    }

    setIsFilterSheetOpen(true);
  };

  const handleApplyFilters = () => {
    // draft → applied
    setSelectedActivities(draftActivities);
    setSelectedType(draftType);
    setExcludePast(draftExcludePast);

    // ✅ apply سه‌حالته
    setMemberFilter(draftMemberFilter);

    if (draftDateRange?.start && draftDateRange?.end) {
      const fromDate = new Date(
        draftDateRange.start.year,
        draftDateRange.start.month - 1,
        draftDateRange.start.day,
        0,
        0,
        0,
        0
      );

      const toDate = new Date(
        draftDateRange.end.year,
        draftDateRange.end.month - 1,
        draftDateRange.end.day,
        23,
        59,
        59,
        999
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

  const handleClearFilters = () => {
    setDraftActivities([]);
    setDraftType("");
    setDraftExcludePast(true);

    // ✅ default: همه فعالیت‌ها => هیچ فیلتری ارسال نشود
    setDraftMemberFilter("ALL");

    setDraftDateRange(null);
  };

  const toggleDraftActivity = (id: string) => {
    setDraftActivities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  return (
    <div className="relative w-full h-full">
      <MapView
        mapLib={maplibregl}
        initialViewState={INITIAL_VIEW_STATE}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
        onMoveEnd={handleMapMoveEnd}
      >
        {events.map((ev) => (
          <Marker
            key={ev.id}
            longitude={ev.location.long}
            latitude={ev.location.lat}
            anchor="bottom"
          >
            <div
              onClick={(e) => handleMarkerClick(e, ev)}
              className="flex flex-col items-center gap-1 cursor-pointer"
            >
              <div className="relative flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 bg-white shadow-md">
                {ev.activity && (
                  <ActivityIcon
                    type={ev.activity as any}
                    className="w-5 h-5 text-sky-600"
                  />
                )}
              </div>

              <div className="w-0 h-0 -mt-1 border-l-[6px] border-r-[6px] border-l-transparent border-r-transparent border-t-8 border-t-white drop-shadow-md" />
            </div>
          </Marker>
        ))}
      </MapView>

      {/* نوار وضعیت لودینگ/خطا */}
      <div
        className="
          absolute top-3 left-3 z-20
          bg-white/90 rounded-md px-2.5 py-1.5
          text-[11px] shadow-sm
          flex items-center gap-2
          rtl
        "
      >
        {isLoadingEvents && <span>در حال دریافت ایونت‌ها...</span>}
        {!isLoadingEvents && !eventsError && (
          <span>تعداد ایونت‌ها: {events.length}</span>
        )}
        {eventsError && <span className="text-red-500">{eventsError}</span>}
      </div>

      {/* دکمه آیکون فیلتر روی مپ */}
      <div className="absolute bottom-4 right-4 z-30">
        <Button
          isIconOnly
          radius="full"
          variant="solid"
          color="primary"
          onPress={openFilterSheet}
          className="shadow-lg"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </Button>
      </div>

      {/* BottomSheet فیلترها */}
      <RehashBottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
      >
        {/* Wrapper: کل bottomsheet را به ستون تقسیم می‌کنیم */}
        <div className="rtl text-right flex flex-col h-[80vh]">
          {/* Content (Scrollable) */}
          <div className="flex-1 overflow-y-auto px-4 pt-4 pb-20">
            {/* pb-28 برای اینکه محتوا زیر فوتر نرود */}

            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold">فیلتر رویدادها</h2>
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

            {/* فیلتر زمانی */}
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
                    value={draftDateRange ?? undefined}
                    onChange={setDraftDateRange}
                  />
                </I18nProvider>
              </div>
            </section>

            <Divider className="my-3" />

            {/* نوع کلی رویداد (type) */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">نوع کلی رویداد</h3>
              <Select
                aria-label="نوع رویداد"
                selectedKeys={draftType ? [draftType] : []}
                className="max-w-xs ml-auto"
                onSelectionChange={(keys) => {
                  const k = Array.from(keys as any)[0] as
                    | ActivityCategory
                    | undefined;
                  setDraftType(k ?? "");
                }}
                placeholder="همه انواع"
                dir="rtl"
              >
                <SelectItem key="SPORTS">ورزشی</SelectItem>
                <SelectItem key="FUN">تفریحی</SelectItem>
                <SelectItem key="INTELLECTUAL">فکری</SelectItem>
                <SelectItem key="OTHER">سایر</SelectItem>
              </Select>
            </section>

            <Divider className="my-3" />

            {/* ✅ فیلتر عضویت (سه حالت) */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">عضویت در رویداد</h3>
              <p className="text-[11px] text-gray-500">
                اگر روی «همه فعالیت‌ها» باشد، هیچ فیلدی به API ارسال نمی‌شود.
              </p>

              <div className="p-4 rounded-xl border border-gray-300">
                <RadioGroup
                  color="success"
                  orientation="horizontal"
                  value={draftMemberFilter}
                  onValueChange={(v) => setDraftMemberFilter(v as MemberFilter)}
                >
                  <Radio value="ALL">همه فعالیت‌ها</Radio>
                  <Radio value="MEMBER">عضو هستم</Radio>
                  <Radio value="NOT_MEMBER">عضو نیستم</Radio>
                </RadioGroup>
              </div>
            </section>

            <Divider className="my-3" />

            {/* excludePast */}
            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold">
                    پنهان کردن گذشته
                  </span>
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

            {/* فعالیت‌ها (activity[]) */}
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
                  <h4 className="text-xs font-semibold text-gray-600">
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

              {groupedActivities.OTHER.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-gray-600">سایر</h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.OTHER.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "bordered"}
                          color="default"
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

          {/* Footer (Sticky) */}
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

      {/* مودال نمایش جزئیات Event */}
      {activeEventId && (
        <EventWrapper
          eventId={activeEventId}
          onClose={() => setActiveEventId(null)}
        />
      )}
    </div>
  );
}
