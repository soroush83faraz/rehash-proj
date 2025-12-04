// app/components/MapClient.tsx
"use client";

import { useEffect, useState } from "react";
import { Map, Marker } from "@vis.gl/react-maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";
import type { MouseEvent as ReactMouseEvent, FormEvent } from "react";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type ActivityType = "football" | "basketball" | "other";

type Activity = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: ActivityType;
  description?: string;
};

type EventFromApi = {
  id: string;
  name: string;
  activity?: string;
  location: {
    lat: number;
    long: number;
    distance?: number;
  };
};

const INITIAL_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

const mapActivityType = (activity?: string): ActivityType => {
  if (!activity) return "other";
  const a = activity.toLowerCase();
  if (a.includes("football") || a.includes("soccer")) return "football";
  if (a.includes("basket")) return "basketball";
  return "other";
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

  // از backend می‌آد
  const [remoteActivities, setRemoteActivities] = useState<Activity[]>([]);

  // فقط local (فرمی که خودت ساختی)
  const [localActivities, setLocalActivities] = useState<Activity[]>([
    {
      id: "local-1",
      lat: 35.72,
      lng: 51.4,
      title: "فوتبال عصر جمعه (local)",
      type: "football",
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
  const { accessToken } = useAuthStore.getState();
  console.log("accessToken", accessToken);

  // 🛰️ تابع fetch از backend
  const fetchEvents = async (lat: number, lng: number, dist = 0.05) => {
    try {
      setIsLoadingEvents(true);
      setEventsError(null);
      const response = await apiFetch(`/events/search`, {
        method: "POST",
        body: JSON.stringify({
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
            limit: 50,
          },
          fields: ["id", "name", "activity", "location"],
        }),
      });
      console.log("response", response);
      if (!response.ok) {
        const text = await response.text();
        console.error("Events search failed:", response.status, text);
        setEventsError("خطا در دریافت ایونت‌ها");
        return;
      }

      const data: EventFromApi[] = await response.json();

      const mapped: Activity[] = data
        .filter((e) => e.location && typeof e.location.lat === "number")
        .map((e) => ({
          id: e.id,
          lat: e.location.lat,
          lng: e.location.long,
          title: e.name,
          type: mapActivityType(e.activity),
          description: undefined,
        }));

      setRemoteActivities(mapped);
    } catch (err) {
      console.error("Error calling /events/search:", err);
      setEventsError("مشکلی در ارتباط با سرور پیش آمد");
    } finally {
      setIsLoadingEvents(false);
    }
  };

  // 🟢 fetch اولیه روی load
  useEffect(() => {
    fetchEvents(INITIAL_VIEW_STATE.latitude, INITIAL_VIEW_STATE.longitude);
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

    // می‌تونی dist رو بر اساس zoom داینامیک کنی، فعلاً ثابت:
    fetchEvents(latitude, longitude, 0.05);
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

    const newActivity: Activity = {
      id: `local-${Date.now().toString()}`,
      lat: pendingLocation.lat,
      lng: pendingLocation.lng,
      title: formTitle || "Activity بدون نام",
      type: formType,
      description: formDescription,
    };

    setLocalActivities((prev) => [...prev, newActivity]);
    setCreateModalOpen(false);
    setPendingLocation(null);
  };

  const getMarkerColor = (type: ActivityType) => {
    if (type === "football") return "green";
    if (type === "basketball") return "orange";
    return "blue";
  };

  const allActivities: Activity[] = [...remoteActivities, ...localActivities];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
      }}
    >
      <Map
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
                  background: getMarkerColor(a.type),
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
      </Map>

      {/* نوار کوچک وضعیت لودینگ/خطا */}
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
              <strong>نوع:</strong>{" "}
              {detailModalActivity.type === "football"
                ? "فوتبال"
                : detailModalActivity.type === "basketball"
                ? "بسکتبال"
                : "سایر"}
            </p>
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
