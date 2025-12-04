// app/components/MapClient.tsx
"use client";

import { useEffect, useState } from "react";
import { Map, Marker } from "@vis.gl/react-maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";
import type { MouseEvent as ReactMouseEvent, FormEvent } from "react";
import maplibregl from "maplibre-gl";
type ActivityType = "football" | "basketball" | "other";

type Activity = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: ActivityType;
  description?: string;
};

const INITIAL_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

export default function MapClient() {
  useEffect(() => {
    // اگر قبلاً لود نشده، پلاگین RTL رو ست کن
    // (lazy = true یعنی فقط وقتی متن RTL دید، پلاگین رو لود کنه)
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

  const [activities, setActivities] = useState<Activity[]>([
    {
      id: "1",
      lat: 35.72,
      lng: 51.4,
      title: "فوتبال عصر جمعه",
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

  // state فرم
  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState<ActivityType>("football");
  const [formDescription, setFormDescription] = useState("");

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat;
    console.log("Clicked at:", lat, lng);

    setPendingLocation({ lat, lng });
    setFormTitle("");
    setFormType("football");
    setFormDescription("");
    setCreateModalOpen(true);
  };

  const handleMarkerClick = (
    e: ReactMouseEvent<HTMLDivElement>,
    activity: Activity
  ) => {
    // نذار کلیک به مپ برسد (که دوباره مودال ساخت باز بشه)
    e.stopPropagation();
    setDetailModalActivity(activity);
  };

  const handleCreateActivity = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingLocation) return;

    const newActivity: Activity = {
      id: Date.now().toString(),
      lat: pendingLocation.lat,
      lng: pendingLocation.lng,
      title: formTitle || "Activity بدون نام",
      type: formType,
      description: formDescription,
    };

    setActivities((prev) => [...prev, newActivity]);
    setCreateModalOpen(false);
    setPendingLocation(null);
  };

  const getMarkerColor = (type: ActivityType) => {
    if (type === "football") return "green";
    if (type === "basketball") return "orange";
    return "blue";
  };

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
      >
        {activities.map((a) => (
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
