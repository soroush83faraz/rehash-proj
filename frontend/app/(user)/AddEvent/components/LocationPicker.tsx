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
                viewBox="0 0 24 24"
                className="w-10 h-10 drop-shadow-xl"
              >
                <path
                  fill="#ff3b30"
                  d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                />
                <circle cx="12" cy="9" r="3" fill="white" />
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
