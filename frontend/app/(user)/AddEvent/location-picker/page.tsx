"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Map as MapView } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";

const DEFAULT_VIEW = {
  latitude: 35.7195,
  longitude: 51.4078,
  zoom: 14,
};

function safeNum(v: string | null): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function LocationPickerFullscreen() {
  const router = useRouter();
  const sp = useSearchParams();

  // ✅ مقصد برگشت
  const to = sp.get("to") || "/AddEvent";

  // ✅ مختصات اولیه (برای ادیت)
  const initialLat = safeNum(sp.get("lat"));
  const initialLng = safeNum(sp.get("lng"));

  const initialViewState = useMemo(() => {
    return {
      latitude: initialLat ?? DEFAULT_VIEW.latitude,
      longitude: initialLng ?? DEFAULT_VIEW.longitude,
      zoom: DEFAULT_VIEW.zoom,
    };
  }, [initialLat, initialLng]);

  const [center, setCenter] = useState({
    lat: initialViewState.latitude,
    lng: initialViewState.longitude,
  });

  useEffect(() => {
    setCenter({ lat: initialViewState.latitude, lng: initialViewState.longitude });
  }, [initialViewState]);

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

  const handleMove = (ev: any) => {
    const { latitude, longitude } = ev.viewState;
    setCenter({ lat: latitude, lng: longitude });
  };

  const confirm = () => {
    // ✅ to رو مقصد قرار بده، و lat/lng/fromPicker رو روی همون ست کن
    const url = new URL(to, window.location.origin);
    url.searchParams.set("lat", String(center.lat));
    url.searchParams.set("lng", String(center.lng));
    url.searchParams.set("fromPicker", "1");

    router.push(url.pathname + "?" + url.searchParams.toString());
  };

  return (
    <div className="w-screen h-screen relative">
      <MapView
        initialViewState={initialViewState}
        onMove={handleMove}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
      />

      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-10 h-10 drop-shadow-xl">
          <path
            fill="#ff3b30"
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
          />
          <circle cx="12" cy="9" r="3" fill="white" />
        </svg>
      </div>

      <button
        onClick={confirm}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold"
      >
        تایید موقعیت
      </button>
    </div>
  );
}
