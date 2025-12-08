"use client";

import { useEffect } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";
import maplibregl from "maplibre-gl";

type Props = {
  lat: number | null;
  lng: number | null;
  error?: string;
  onLocationChange: (lat: number, lng: number) => void;
};

const DEFAULT_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

export default function LocationPicker({
  lat,
  lng,
  error,
  onLocationChange,
}: Props) {
  const hasLocation = lat !== null && lng !== null;

  // RTL plugin برای فارسی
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

  const handleMapClick = (e: MapLayerMouseEvent) => {
    const { lat: clickLat, lng: clickLng } = e.lngLat;
    onLocationChange(clickLat, clickLng);
  };

  const initialViewState = hasLocation
    ? {
        longitude: lng as number,
        latitude: lat as number,
        zoom: DEFAULT_VIEW_STATE.zoom,
      }
    : DEFAULT_VIEW_STATE;

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        موقعیت روی نقشه <span className="text-red-500">*</span>
      </label>

      <div className="w-full h-48 rounded-2xl border border-gray-200 overflow-hidden relative">
        <MapView
          style={{ width: "100%", height: "100%", direction: "ltr" }}
          mapStyle="/map-styles/persianv1.json"
          initialViewState={initialViewState}
          onClick={handleMapClick}
        >
          {hasLocation && (
            <Marker
              latitude={lat as number}
              longitude={lng as number}
              anchor="bottom"
            >
              <div className="flex flex-col items-center gap-1">
                <div className="bg-white px-2 py-0.5 rounded text-[10px] shadow text-gray-800">
                  لوکیشن انتخاب‌شده
                </div>
                <div
                  className="w-4 h-4 rounded-full border-2 border-white shadow"
                  style={{ backgroundColor: "#2563eb" }}
                />
              </div>
            </Marker>
          )}
        </MapView>

        {!hasLocation && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-xs pointer-events-none">
            روی نقشه کلیک کن تا موقعیت را انتخاب کنی
          </div>
        )}
      </div>

      {hasLocation && (
        <p className="text-xs text-gray-500 mt-1">
          lat: {lat?.toFixed(5)} – lng: {lng?.toFixed(5)}
        </p>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
