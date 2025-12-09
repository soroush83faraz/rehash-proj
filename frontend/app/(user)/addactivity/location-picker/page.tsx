"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Map as MapView } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";
import Image from "next/image";

const DEFAULT_VIEW = {
  latitude: 35.7195,
  longitude: 51.4078,
  zoom: 14,
};

export default function LocationPickerFullscreen() {
  const router = useRouter();

  const [center, setCenter] = useState({
    lat: DEFAULT_VIEW.latitude,
    lng: DEFAULT_VIEW.longitude,
  });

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

  // هر بار نقشه حرکت می‌کند → مرکز جدید ثبت شود
  const handleMove = (ev: any) => {
    const { latitude, longitude } = ev.viewState;
    setCenter({ lat: latitude, lng: longitude });
  };

  const confirm = () => {
    router.push(
      `/addactivity?lat=${center.lat}&lng=${center.lng}&fromPicker=1`
    );
  };

  return (
    <div className="w-screen h-screen relative">
      {/* MAP */}
      <MapView
        initialViewState={DEFAULT_VIEW}
        onMove={handleMove}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
      />

      {/* FIXED MARKER IN CENTER */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-10 h-10 drop-shadow-xl"
        >
          <path
            fill="#ff3b30"
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
          />
          <circle cx="12" cy="9" r="3" fill="white" />
        </svg>
      </div>

      {/* Confirm Button */}
      <button
        onClick={confirm}
        className="
          absolute bottom-6 left-1/2 -translate-x-1/2
          w-[90%] py-3 rounded-xl
          bg-blue-600 text-white text-sm font-semibold
        "
      >
        تایید موقعیت
      </button>
    </div>
  );
}
