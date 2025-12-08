// app/components/MapClient.tsx
"use client";

import { useEffect, useState } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import type { MouseEvent as ReactMouseEvent, FormEvent } from "react";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import EventWrapper from "../ui/cards/EventCardWrapper";

// دسته‌بندی اصلی فعالیت‌ها
type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL" | "OTHER";

// مدل واحد Event در فرانت
type Event = {
  id: string;
  name: string;
  description?: string | null;
  activity?: string; // activityId مثل "football" یا "cafe_hangout"
  location: {
    lat: number;
    long: number;
    distance?: number;
  };
  startTime?: string;
  category: ActivityCategory; // بر اساس activityId
  isMember?: boolean;
  is_host?: boolean;
};

type MembershipFilter = "all" | "member" | "not_member";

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
    label: id, // بعداً اگر خواستی می‌تونی اینجا label فارسی بذاری
  })
);

// 🔹 داینامیک کردن dist بر اساس zoom
// اینجا فرض می‌کنیم backend با همین واحد کار می‌کند. اگر متر می‌خواهد باید تبدیل بشود.
const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09;
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15;
  if (zoom >= 10) return 0.4;
  return 5;
};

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

  // فیلتر زمانی
  const [timeFilterOpen, setTimeFilterOpen] = useState(false);
  const [timeFilterFrom, setTimeFilterFrom] = useState("");
  const [timeFilterTo, setTimeFilterTo] = useState("");
  const [activeDateFilter, setActiveDateFilter] = useState<{
    from?: string;
    to?: string;
  } | null>(null);

  // فیلترهای activity / type / is_member
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityCategory | "">("");
  const [membershipFilter, setMembershipFilter] =
    useState<MembershipFilter>("all");

  // آخرین مرکز مپ
  const [currentCenter, setCurrentCenter] = useState({
    lat: INITIAL_VIEW_STATE.latitude,
    lng: INITIAL_VIEW_STATE.longitude,
    zoom: INITIAL_VIEW_STATE.zoom,
  });

  // فقط برای debug
  const { accessToken } = useAuthStore.getState();
  console.log("accessToken", accessToken);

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
        filter: {
          excludePast: true,
        },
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

      // 🔹 فیلتر activity[]
      if (selectedActivities.length > 0) {
        body.filter.activity = selectedActivities;
      }

      // 🔹 فیلتر type
      if (selectedType) {
        body.filter.type = selectedType; // "SPORTS" | "FUN" | ...
      }

      // 🔹 فیلتر is_member
      if (membershipFilter === "member") {
        body.filter.is_member = true;
      } else if (membershipFilter === "not_member") {
        body.filter.is_member = false;
      }
      // اگر "all" است → اصلاً is_member را نمی‌فرستیم

      // 🔹 فیلتر زمانی که BACKEND روی startTime اعمال می‌کند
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

      // 🔹 اطمینان دوبل: فیلتر startTime در خود فرانت هم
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

  // 🟢 هر وقت مرکز مپ یا فیلترها عوض شدند → fetch جدید
  useEffect(() => {
    const dist = getDistForZoom(currentCenter.zoom);
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentCenter,
    selectedActivities,
    selectedType,
    membershipFilter,
    activeDateFilter,
  ]);

  // فقط مرکز مپ را آپدیت کن، fetch از طریق useEffect انجام می‌شود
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
    setActiveEventId(event.id); // باز کردن eventWrapper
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

  const handleSubmitTimeFilter = (e: FormEvent) => {
    e.preventDefault();

    const fromIso = timeFilterFrom
      ? new Date(timeFilterFrom).toISOString()
      : undefined;
    const toIso = timeFilterTo
      ? new Date(timeFilterTo).toISOString()
      : undefined;

    setActiveDateFilter(fromIso || toIso ? { from: fromIso, to: toIso } : null);

    setTimeFilterOpen(false);
    // fetch از طریق useEffect انجام می‌شود
  };

  const handleClearTimeFilter = () => {
    setTimeFilterFrom("");
    setTimeFilterTo("");
    setActiveDateFilter(null);
    setTimeFilterOpen(false);
    // fetch از طریق useEffect انجام می‌شود
  };

  const handleToggleActivity = (id: string) => {
    setSelectedActivities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
      }}
    >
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
                {ev.name}
              </div>
              <div
                style={{
                  background: getMarkerColor(ev.category),
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  border: "2px solid white",
                  boxShadow: "0 0 4px rgba(0,0,0,0.4)",
                }}
                title={ev.name}
              />
            </div>
          </Marker>
        ))}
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

      {/* دکمهٔ فیلتر زمانی */}
      <button
        onClick={() => setTimeFilterOpen(true)}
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
        فیلتر زمانی
      </button>

      {/* پنل فیلترهای activity / type / is_member */}
      <div
        style={{
          position: "absolute",
          top: 50,
          right: 10,
          background: "rgba(255,255,255,0.95)",
          padding: 10,
          borderRadius: 8,
          boxShadow: "0 0 6px rgba(0,0,0,0.25)",
          width: 260,
          maxHeight: "70%",
          overflowY: "auto",
          direction: "rtl",
          fontSize: 12,
        }}
      >
        <h4 style={{ margin: "0 0 8px 0", fontSize: 13 }}>فیلترها</h4>

        {/* type */}
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12 }}>
            نوع کلی (type)
          </label>
          <select
            value={selectedType}
            onChange={(e) =>
              setSelectedType(e.target.value as ActivityCategory | "")
            }
            style={{
              width: "100%",
              padding: "4px 6px",
              borderRadius: 4,
              border: "1px solid #ccc",
              fontSize: 12,
            }}
          >
            <option value="">همه</option>
            <option value="SPORTS">ورزشی</option>
            <option value="FUN">تفریحی</option>
            <option value="INTELLECTUAL">فکری</option>
            <option value="OTHER">سایر</option>
          </select>
        </div>

        {/* is_member */}
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12 }}>
            عضویت در ایونت (is_member)
          </label>
          <div
            style={{
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              fontSize: 11,
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <input
                type="radio"
                name="membership"
                value="all"
                checked={membershipFilter === "all"}
                onChange={() => setMembershipFilter("all")}
              />
              همه
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <input
                type="radio"
                name="membership"
                value="member"
                checked={membershipFilter === "member"}
                onChange={() => setMembershipFilter("member")}
              />
              فقط عضو هستم
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <input
                type="radio"
                name="membership"
                value="not_member"
                checked={membershipFilter === "not_member"}
                onChange={() => setMembershipFilter("not_member")}
              />
              فقط عضو نیستم
            </label>
          </div>
        </div>

        {/* activity[] */}
        <div style={{ marginTop: 8 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12 }}>
            فعالیت‌ها (activity[])
          </label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 4,
            }}
          >
            {ACTIVITY_FILTER_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 11,
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedActivities.includes(opt.id)}
                  onChange={() => handleToggleActivity(opt.id)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* مودال فیلتر زمانی */}
      {timeFilterOpen && (
        <div
          onClick={() => setTimeFilterOpen(false)}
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
              maxWidth: 420,
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              textAlign: "right",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 12 }}>
              فیلتر بر اساس بازهٔ زمانی (startTime)
            </h2>

            <form onSubmit={handleSubmitTimeFilter}>
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  تاریخ و زمان شروع
                </label>
                <input
                  type="datetime-local"
                  value={timeFilterFrom}
                  onChange={(e) => setTimeFilterFrom(e.target.value)}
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
                  تاریخ و زمان پایان
                </label>
                <input
                  type="datetime-local"
                  value={timeFilterTo}
                  onChange={(e) => setTimeFilterTo(e.target.value)}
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
                  onClick={handleClearTimeFilter}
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
                  حذف فیلتر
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
                  اعمال فیلتر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
