// app/components/MapClient.tsx
"use client";

import { useEffect, useState, FormEvent } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
// 👇 مسیر رو با چیزی که خودت داری هماهنگ کن
import EventDetailsWrapper from "@/components/ui/cards/EventDetailWrapper";

type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL" | "OTHER";

type EventSummary = {
  id: string;
  name: string;
  description?: string | null;
  startTime?: string;
  participantCount?: number;
  maxParticipants?: number;
  location: {
    lat: number;
    long: number;
    distance?: number;
  };
  activity?: string;
  is_host?: boolean;
  isMember?: boolean;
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

// 🔹 داینامیک کردن dist بر اساس zoom
// (اگر بک‌اند متر می‌خواهد و این‌ها درجه است، بعداً تبدیل کن)
const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09;
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15;
  if (zoom >= 10) return 0.4;
  return 5;
};

type IsMemberFilter = "all" | "member" | "not_member";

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

  const [events, setEvents] = useState<EventSummary[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // 📍 مرکز فعلی مپ
  const [currentCenter, setCurrentCenter] = useState({
    lat: INITIAL_VIEW_STATE.latitude,
    lng: INITIAL_VIEW_STATE.longitude,
    zoom: INITIAL_VIEW_STATE.zoom,
  });

  // 🔎 فیلترها (بر اساس API)
  const [isMemberFilter, setIsMemberFilter] = useState<IsMemberFilter>("all");
  const [activityFilter, setActivityFilter] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<ActivityCategory | "">("");
  const [excludePast, setExcludePast] = useState(true);

  // برای ورودی‌های datetime-local
  const [timeFilterModalOpen, setTimeFilterModalOpen] = useState(false);
  const [timeFilterFromInput, setTimeFilterFromInput] = useState("");
  const [timeFilterToInput, setTimeFilterToInput] = useState("");
  const [dateFromIso, setDateFromIso] = useState<string | undefined>(undefined);
  const [dateToIso, setDateToIso] = useState<string | undefined>(undefined);

  // ایونت انتخاب شده برای نمایش جزئیات
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // فقط برای debug
  const { accessToken } = useAuthStore.getState();
  console.log("accessToken", accessToken);

  // 🛰️ تابع مشترک fetch از backend
  const fetchEvents = async (
    lat: number,
    lng: number,
    dist: number,
    options?: {
      dateFromOverride?: string;
      dateToOverride?: string;
      isMemberOverride?: IsMemberFilter;
      activityOverride?: string[];
      typeOverride?: ActivityCategory | "";
      excludePastOverride?: boolean;
    }
  ) => {
    try {
      setIsLoadingEvents(true);
      setEventsError(null);

      const effectiveIsMember = options?.isMemberOverride ?? isMemberFilter;
      const effectiveActivities = options?.activityOverride ?? activityFilter;
      const effectiveType = options?.typeOverride ?? typeFilter;
      const effectiveExcludePast = options?.excludePastOverride ?? excludePast;
      const effectiveDateFrom = options?.dateFromOverride ?? dateFromIso;
      const effectiveDateTo = options?.dateToOverride ?? dateToIso;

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
        // فقط فیلدهای لازم برای مپ
        fields: ["id", "name", "activity", "location", "startTime", "isMember"],
      };

      // is_member
      if (effectiveIsMember === "member") {
        body.filter.is_member = true;
      } else if (effectiveIsMember === "not_member") {
        body.filter.is_member = false;
      }

      // activity[]
      if (effectiveActivities.length > 0) {
        body.filter.activity = effectiveActivities;
      }

      // type (SPORTS / FUN / INTELLECTUAL / OTHER)
      if (effectiveType) {
        body.filter.type = effectiveType;
      }

      // excludePast
      if (typeof effectiveExcludePast === "boolean") {
        body.filter.excludePast = effectiveExcludePast;
      }

      // dateFrom / dateTo
      if (effectiveDateFrom) {
        body.filter.dateFrom = effectiveDateFrom;
      }
      if (effectiveDateTo) {
        body.filter.dateTo = effectiveDateTo;
      }

      const response = await apiFetch(`/events/search`, {
        method: "POST",
        body: JSON.stringify(body),
      });

      console.log("search body:", body);
      console.log("response", response);

      if (!response.ok) {
        const text = await response.text();
        console.error("Events search failed:", response.status, text);
        setEventsError("خطا در دریافت ایونت‌ها");
        return;
      }

      const data: EventSummary[] = await response.json();
      console.log("data", data);

      const mapped = data.filter(
        (e) => e.location && typeof e.location.lat === "number"
      );

      setEvents(mapped);
    } catch (err) {
      console.error("Error calling /events/search:", err);
      setEventsError("مشکلی در ارتباط با سرور پیش آمد");
    } finally {
      setIsLoadingEvents(false);
    }
  };

  // 🟢 fetch اولیه روی load
  useEffect(() => {
    const initialDist = getDistForZoom(INITIAL_VIEW_STATE.zoom);
    fetchEvents(
      INITIAL_VIEW_STATE.latitude,
      INITIAL_VIEW_STATE.longitude,
      initialDist
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // وقتی مپ حرکتش تموم شد، دوباره سرچ کن با فیلترهای فعلی
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMapMoveEnd = (event: any) => {
    const { longitude, latitude, zoom } = event.viewState;
    console.log("MoveEnd:", latitude, longitude, zoom);

    const dist = getDistForZoom(zoom);

    setCurrentCenter({ lat: latitude, lng: longitude, zoom });

    fetchEvents(latitude, longitude, dist);
  };

  // کلیک روی مارکر → باز کردن EventDetailsWrapper
  const handleMarkerClick = (eventId: string) => {
    setSelectedEventId(eventId);
  };

  const getMarkerColor = (category: ActivityCategory) => {
    switch (category) {
      case "SPORTS":
        return "#22c55e"; // سبز
      case "FUN":
        return "#f97316"; // نارنجی
      case "INTELLECTUAL":
        return "#3b82f6"; // آبی
      case "OTHER":
      default:
        return "#6b7280"; // خاکستری
    }
  };

  // سابمیت مودال فیلترها
  const handleSubmitFilters = (e: FormEvent) => {
    e.preventDefault();

    const fromIso = timeFilterFromInput
      ? new Date(timeFilterFromInput).toISOString()
      : undefined;
    const toIso = timeFilterToInput
      ? new Date(timeFilterToInput).toISOString()
      : undefined;

    setDateFromIso(fromIso);
    setDateToIso(toIso);

    setTimeFilterModalOpen(false);

    const dist = getDistForZoom(currentCenter.zoom);

    // با فیلترهای جدید سرچ کن (به جای reliance روی state async)
    fetchEvents(currentCenter.lat, currentCenter.lng, dist, {
      dateFromOverride: fromIso,
      dateToOverride: toIso,
    });
  };

  const handleClearFilters = () => {
    setIsMemberFilter("all");
    setActivityFilter([]);
    setTypeFilter("");
    setExcludePast(true);

    setTimeFilterFromInput("");
    setTimeFilterToInput("");
    setDateFromIso(undefined);
    setDateToIso(undefined);

    setTimeFilterModalOpen(false);

    const dist = getDistForZoom(currentCenter.zoom);
    fetchEvents(currentCenter.lat, currentCenter.lng, dist, {
      isMemberOverride: "all",
      activityOverride: [],
      typeOverride: "",
      excludePastOverride: true,
      dateFromOverride: undefined,
      dateToOverride: undefined,
    });
  };

  // لیست ساده از activity id‌ها برای فیلتر (می‌تونی کامل‌ترش کنی)
  const AVAILABLE_ACTIVITIES = [
    "football",
    "futsal",
    "volleyball",
    "basketball",
    "badminton",
    "tennis",
    "pingpong",
    "running",
    "hiking",
    "cycling",
    "swimming",
    "coffee",
    "cafe_hangout",
    "friendly_gathering",
    "park_walk",
    "cinema",
    "restaurant",
    "mafia",
    "picnic",
    "group_meal",
    "reading",
    "group_study",
    "chess",
    "puzzles",
    "discussion",
  ];

  const handleActivityFilterChange = (value: string) => {
    setActivityFilter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  return (
    <div
      style={{
        position: "relative",
      }}
    >
      <MapView
        initialViewState={INITIAL_VIEW_STATE}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
        // ❌ دیگه روی مپ کلیک برای ساخت activity نداریم
        onMoveEnd={handleMapMoveEnd}
      >
        {events.map((e) => {
          const category = getCategoryForActivityId(e.activity);
          return (
            <Marker
              key={e.id}
              longitude={e.location.long}
              latitude={e.location.lat}
              anchor="bottom"
            >
              <div
                onClick={(ev) => {
                  ev.stopPropagation();
                  handleMarkerClick(e.id);
                }}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  cursor: "pointer",
                }}
              >
                <div
                  dir="rtl"
                  style={{
                    background: "white",
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontSize: 10,
                    boxShadow: "0 0 4px rgba(0,0,0,0.3)",
                    whiteSpace: "nowrap",
                    textAlign: "right",
                  }}
                >
                  {e.name}
                </div>
                <div
                  style={{
                    background: getMarkerColor(category),
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    border: "2px solid white",
                    boxShadow: "0 0 4px rgba(0,0,0,0.4)",
                  }}
                  title={e.name}
                />
              </div>
            </Marker>
          );
        })}
      </MapView>

      {/* نوار وضعیت لودینگ/خطا */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "rgba(255,255,255,0.9)",
          padding: "4px 8px",
          borderRadius: 4,
          fontSize: 11,
          boxShadow: "0 0 4px rgba(0,0,0,0.2)",
          direction: "rtl",
        }}
      >
        {isLoadingEvents && <span>در حال دریافت ایونت‌ها...</span>}
        {!isLoadingEvents && !eventsError && (
          <span>تعداد ایونت‌ها: {events.length}</span>
        )}
        {eventsError && <span style={{ color: "red" }}>{eventsError}</span>}
      </div>

      {/* دکمهٔ فیلترها */}
      <button
        onClick={() => setTimeFilterModalOpen(true)}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          padding: "6px 10px",
          fontSize: 12,
          borderRadius: 6,
          border: "none",
          background: "#2563eb",
          color: "white",
          cursor: "pointer",
          boxShadow: "0 0 4px rgba(0,0,0,0.3)",
        }}
      >
        فیلترها
      </button>

      {/* مودال فیلترها (زمان + isMember + type + activity + excludePast) */}
      {timeFilterModalOpen && (
        <div
          onClick={() => setTimeFilterModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              padding: 20,
              borderRadius: 8,
              width: "90%",
              maxWidth: 480,
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              textAlign: "right",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 12 }}>فیلتر ایونت‌ها</h2>

            <form onSubmit={handleSubmitFilters}>
              {/* is_member */}
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  عضویت
                </label>
                <select
                  value={isMemberFilter}
                  onChange={(e) =>
                    setIsMemberFilter(e.target.value as IsMemberFilter)
                  }
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    direction: "rtl",
                  }}
                >
                  <option value="all">همهٔ ایونت‌ها</option>
                  <option value="member">
                    فقط ایونت‌هایی که عضو آن‌ها هستم
                  </option>
                  <option value="not_member">
                    فقط ایونت‌هایی که عضو آن‌ها نیستم
                  </option>
                </select>
              </div>

              {/* type (category) */}
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  نوع کلی (type)
                </label>
                <select
                  value={typeFilter}
                  onChange={(e) =>
                    setTypeFilter(e.target.value as ActivityCategory | "")
                  }
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    direction: "rtl",
                  }}
                >
                  <option value="">همه</option>
                  <option value="SPORTS">ورزشی (SPORTS)</option>
                  <option value="FUN">تفریحی (FUN)</option>
                  <option value="INTELLECTUAL">فکری (INTELLECTUAL)</option>
                  <option value="OTHER">سایر (OTHER)</option>
                </select>
              </div>

              {/* activity[] */}
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  فعالیت‌ها (activity)
                </label>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 6,
                    fontSize: 12,
                  }}
                >
                  {AVAILABLE_ACTIVITIES.map((act) => {
                    const active = activityFilter.includes(act);
                    return (
                      <button
                        key={act}
                        type="button"
                        onClick={() => handleActivityFilterChange(act)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: 999,
                          border: active
                            ? "1px solid #2563eb"
                            : "1px solid #d1d5db",
                          background: active ? "#dbeafe" : "#f9fafb",
                          cursor: "pointer",
                        }}
                      >
                        {act}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* excludePast */}
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={excludePast}
                    onChange={(e) => setExcludePast(e.target.checked)}
                  />
                  فقط ایونت‌های آینده (excludePast)
                </label>
              </div>

              {/* dateFrom / dateTo */}
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  تاریخ و زمان شروع (dateFrom)
                </label>
                <input
                  type="datetime-local"
                  value={timeFilterFromInput}
                  onChange={(e) => setTimeFilterFromInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    direction: "rtl",
                  }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  تاریخ و زمان پایان (dateTo)
                </label>
                <input
                  type="datetime-local"
                  value={timeFilterToInput}
                  onChange={(e) => setTimeFilterToInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    direction: "rtl",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  onClick={handleClearFilters}
                  style={{
                    flex: 1,
                    padding: "6px 12px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    background: "#f5f5f5",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  حذف همهٔ فیلترها
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: "6px 12px",
                    borderRadius: 4,
                    border: "none",
                    background: "#2563eb",
                    color: "white",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  اعمال فیلترها
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نمایش جزئیات ایونت انتخاب‌شده */}
      {selectedEventId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
          }}
          onClick={() => setSelectedEventId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 520,
              width: "95%",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "white",
              borderRadius: 12,
              padding: 16,
            }}
          >
            {/* این کامپوننت طبق توضیح خودت، خودش apiFetch می‌زند و
                داده را به EventDetailsCard با props زیر پاس می‌دهد:
                {
                  id, name, description, activityType, startDateTime,
                  capacity, membersCount, locationName, latitude, longitude,
                  members, initialIsMember, errorMessage?
                }
             */}
            <EventDetailsWrapper
              eventId={selectedEventId}
              onClose={() => setSelectedEventId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
