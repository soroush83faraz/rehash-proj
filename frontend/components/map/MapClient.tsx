// app/components/MapClient.tsx
"use client";

import { useState } from "react";
import { Map, Marker } from "@vis.gl/react-maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";

type Activity = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  type: "football" | "basketball" | "other";
};

const INITIAL_VIEW_STATE = {
  longitude: 51.3890, // Tehran
  latitude: 35.6892,
  zoom: 11,
};

export default function MapClient() {
  const [activities, setActivities] = useState<Activity[]>([
    {
      id: "1",
      lat: 35.72,
      lng: 51.4,
      title: "فوتبال عصر جمعه",
      type: "football",
    },
  ]);

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat;

    console.log("Clicked at:", lat, lng);

    // فعلاً برای تست، هر کلیک یه activity جدید اضافه می‌کنه
    setActivities((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        lat,
        lng,
        title: "Activity جدید",
        type: "other",
      },
    ]);
  };

  const getMarkerColor = (type: Activity["type"]) => {
    if (type === "football") return "green";
    if (type === "basketball") return "orange";
    return "blue";
  };

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Map
        initialViewState={INITIAL_VIEW_STATE}
        // استایل آماده‌ی OpenFreeMap (بعداً استایل custom خودت رو جایگزین می‌کنی)
        mapStyle="https://tiles.openfreemap.org/styles/bright"
        // مپ تمام فضای والد رو می‌گیره
        style={{ width: "100%", height: "100%" }}
        onClick={handleMapClick}
      >
        {activities.map((a) => (
          <Marker
            key={a.id}
            longitude={a.lng}
            latitude={a.lat}
            anchor="bottom"
          >
            {/* Marker ساده اما قابل شخصی‌سازی */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div
                style={{
                  background: "white",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontSize: 10,
                  boxShadow: "0 0 4px rgba(0,0,0,0.3)",
                  direction: "rtl",
                  whiteSpace: "nowrap",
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
    </div>
  );
}
