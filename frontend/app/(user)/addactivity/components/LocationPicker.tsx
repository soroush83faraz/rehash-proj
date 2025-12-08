"use client";

import Link from "next/link";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";
import { useEffect } from "react";
import Image from "next/image";

type Props = {
  lat: number | null;
  lng: number | null;
  error?: string;
};

export default function LocationPicker({ lat, lng, error }: Props) {
  const hasLocation = lat !== null && lng !== null;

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

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        موقعیت روی نقشه <span className="text-red-500">*</span>
      </label>

      {/* Mini Map Preview */}
      <div className="w-full h-40 rounded-xl overflow-hidden border border-gray-200 relative">
        {hasLocation ? (
          <MapView
            mapStyle="/map-styles/persianv1.json"
            style={{ width: "100%", height: "100%", direction: "ltr" }}
            initialViewState={{
              latitude: lat!,
              longitude: lng!,
              zoom: 15,
            }}
            interactive={false} // فقط نمایش
          >
            <Marker latitude={lat!} longitude={lng!} anchor="bottom">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="red"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-6 h-6 drop-shadow"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                />
              </svg>
            </Marker>
          </MapView>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
            موقعیتی انتخاب نشده
          </div>
        )}
      </div>

      {/* Select Button */}
      <Link
        href="/addactivity/location-picker"
        className="
          mt-3 w-full block text-center bg-blue-600 text-white py-2 rounded-xl
          text-sm font-medium
        "
      >
        انتخاب موقعیت روی نقشه
      </Link>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
