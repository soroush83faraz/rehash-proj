// app/components/MapClient.tsx
"use client";

import { useEffect, useState } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";
import type { MouseEvent as ReactMouseEvent, FormEvent } from "react";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type ActivityType = "football" | "basketball" | "other";

type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL" | "OTHER";

type Activity = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: ActivityType; // نوع جزئی (فعلاً برای لوکال‌ها)
  category: ActivityCategory; // دسته‌بندی اصلی برای رنگ
  description?: string;
  startTime?: string; // برای نمایش در مودال و فیلتر زمانی
};

type EventFromApi = {
  id: string;
  name: string;
  activity?: string; // activityId مثل "football" یا "cafe_hangout"
  location: {
    lat: number;
    long: number;
    distance?: number;
  };
  startTime?: string;
};

const INITIAL_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

// 🔹 مپ فعالیت → دسته‌بندی (بر اساس لیستی که دادی)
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

// قبلی: فقط برای تفکیک چند مورد ساده (لوکال‌ها)
const mapActivityType = (activity?: string): ActivityType => {
  if (!activity) return "other";
  const a = activity.toLowerCase();
  if (a.includes("football") || a.includes("soccer")) return "football";
  if (a.includes("basket")) return "basketball";
  return "other";
};

// 🔹 داینامیک کردن dist بر اساس zoom
// (اینجا واحد رو ادامه می‌دیم همون 0.x درجه؛ اگر سرور می‌خواد متر، این اعداد رو به متر تبدیل کن)
const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09; // خیلی زوم شده → ناحیه کوچیک
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15; // حدوداً چند کیلومتر دور مرکز
  if (zoom >= 10) return 0.4;
  return 5; // خیلی zoom out → محدوده بزرگ‌تر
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

  const [remoteActivities, setRemoteActivities] = useState<Activity[]>([]);

  const [localActivities, setLocalActivities] = useState<Activity[]>([
    {
      id: "local-1",
      lat: 35.72,
      lng: 51.4,
      title: "فوتبال عصر جمعه (local)",
      type: "football",
      category: "SPORTS",
      description: "یه بازی دوستانه برای عصر جمعه.",
    },
  ]);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalActivity, setDetailModalActivity] =
    useState<Activity | null>(null);
  const [pendingLocation, setPendingLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState<ActivityType>("football");
  const [formDescription, setFormDescription] = useState("");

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
        fields: ["id", "name", "activity", "location", "startTime"],
      };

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

      let data: EventFromApi[] = await response.json();
      console.log("data", data);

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

      const mapped: Activity[] = data
        .filter((e) => e.location && typeof e.location.lat === "number")
        .map((e) => ({
          id: e.id,
          lat: e.location.lat,
          lng: e.location.long,
          title: e.name,
          type: mapActivityType(e.activity),
          category: getCategoryForActivityId(e.activity),
          description: undefined,
          startTime: e.startTime,
        }));

      // اگر فیلتر زمانی داریم → فقط همین mapped
      if (activeDateFilter) {
        setRemoteActivities(mapped);
      } else {
        // بدون فیلتر زمانی → cache + merge
        setRemoteActivities((prev) => {
          const byId = new Map<string, Activity>();
          prev.forEach((a) => byId.set(a.id, a));
          mapped.forEach((a) => byId.set(a.id, a));
          return Array.from(byId.values());
        });
      }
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

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat;
    console.log("Clicked at:", lat, lng);

    setPendingLocation({ lat, lng });
    setFormTitle("");
    setFormType("football");
    setFormDescription("");
    setCreateModalOpen(true);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMapMoveEnd = (event: any) => {
    const { longitude, latitude, zoom } = event.viewState;
    console.log("MoveEnd:", latitude, longitude, zoom);

    setCurrentCenter({ lat: latitude, lng: longitude, zoom });

    const dist = getDistForZoom(zoom);
    fetchEvents(latitude, longitude, dist);
  };

  const handleMarkerClick = (
    e: ReactMouseEvent<HTMLDivElement>,
    activity: Activity
  ) => {
    e.stopPropagation();
    setDetailModalActivity(activity);
  };

  const handleCreateActivity = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingLocation) return;

    const category: ActivityCategory =
      formType === "football" || formType === "basketball" ? "SPORTS" : "OTHER";

    const newActivity: Activity = {
      id: `local-${Date.now().toString()}`,
      lat: pendingLocation.lat,
      lng: pendingLocation.lng,
      title: formTitle || "Activity بدون نام",
      type: formType,
      category,
      description: formDescription,
    };

    setLocalActivities((prev) => [...prev, newActivity]);
    setCreateModalOpen(false);
    setPendingLocation(null);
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

  const allActivities: Activity[] = [...remoteActivities, ...localActivities];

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

    const dist = getDistForZoom(currentCenter.zoom);
    // بعد از اعمال فیلتر، یه بار با مرکز فعلی سرچ کن
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
  };

  const handleClearTimeFilter = () => {
    setTimeFilterFrom("");
    setTimeFilterTo("");
    setActiveDateFilter(null);
    setTimeFilterOpen(false);

    const dist = getDistForZoom(currentCenter.zoom);
    // بعد از حذف فیلتر، cache mode فعال می‌شه، یه بار جدید بگیر
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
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
        initialViewState={INITIAL_VIEW_STATE}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
        onClick={handleMapClick}
        onMoveEnd={handleMapMoveEnd}
      >
        {allActivities.map((a) => (
          <Marker key={a.id} longitude={a.lng} latitude={a.lat} anchor="bottom">
            <div
              onClick={(e) => handleMarkerClick(e, a)}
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
                {a.title}
              </div>
              <div
                style={{
                  background: getMarkerColor(a.category),
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  border: "2px solid white",
                  boxShadow: "0 0 4px rgba(0,0,0,0.4)",
                }}
                title={a.title}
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
          <span>تعداد ایونت‌ها: {remoteActivities.length}</span>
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

      {/* مودال ساخت activity جدید */}
      {createModalOpen && pendingLocation && (
        <div
          onClick={() => setCreateModalOpen(false)}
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
              maxWidth: 400,
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 12, textAlign: "right" }}>
              ساخت Activity جدید
            </h2>
            <p
              style={{
                marginTop: 0,
                marginBottom: 12,
                fontSize: 12,
                color: "#555",
                textAlign: "right",
              }}
            >
              مختصات انتخاب‌شده: {pendingLocation.lat.toFixed(4)} ,{" "}
              {pendingLocation.lng.toFixed(4)}
            </p>

            <form
              onSubmit={handleCreateActivity}
              style={{ textAlign: "right" }}
            >
              <div style={{ marginBottom: 10 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  عنوان Activity
                </label>
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثلاً فوتبال عصر جمعه"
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

              <div style={{ marginBottom: 10 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  نوع Activity
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as ActivityType)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    direction: "rtl",
                  }}
                >
                  <option value="football">فوتبال</option>
                  <option value="basketball">بسکتبال</option>
                  <option value="other">سایر</option>
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{ display: "block", marginBottom: 4, fontSize: 13 }}
                >
                  توضیحات
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="مثلاً سطح بازی، تعداد نفرات، ساعت شروع و..."
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    fontSize: 13,
                    resize: "vertical",
                    direction: "rtl",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                    background: "#f5f5f5",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "6px 12px",
                    borderRadius: 4,
                    border: "none",
                    background: "#2563eb",
                    color: "white",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  ایجاد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* مودال نمایش جزئیات activity */}
      {detailModalActivity && (
        <div
          onClick={() => setDetailModalActivity(null)}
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
              maxWidth: 400,
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              textAlign: "right",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 12 }}>جزئیات Activity</h2>
            <p style={{ margin: "4px 0" }}>
              <strong>عنوان:</strong> {detailModalActivity.title}
            </p>
            <p style={{ margin: "4px 0" }}>
              <strong>دسته‌بندی:</strong>{" "}
              {detailModalActivity.category === "SPORTS"
                ? "ورزشی"
                : detailModalActivity.category === "FUN"
                ? "تفریحی"
                : detailModalActivity.category === "INTELLECTUAL"
                ? "فکری"
                : "سایر"}
            </p>
            {detailModalActivity.startTime && (
              <p style={{ margin: "4px 0" }}>
                <strong>زمان شروع:</strong>{" "}
                {new Date(detailModalActivity.startTime).toLocaleString(
                  "fa-IR"
                )}
              </p>
            )}
            <p style={{ margin: "4px 0" }}>
              <strong>مختصات:</strong> {detailModalActivity.lat.toFixed(4)} ,{" "}
              {detailModalActivity.lng.toFixed(4)}
            </p>
            {detailModalActivity.description && (
              <p style={{ margin: "8px 0" }}>
                <strong>توضیحات:</strong> {detailModalActivity.description}
              </p>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 16,
              }}
            >
              <button
                type="button"
                onClick={() => setDetailModalActivity(null)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 4,
                  border: "none",
                  background: "#2563eb",
                  color: "white",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
