"use client";

import Link from "next/link";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";
import { useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Props = {
  lat: number | null;
  lng: number | null;
  error?: string;
  url?: string; // optional override
};

export default function LocationPicker({ lat, lng, error, url }: Props) {
  const hasLocation = lat !== null && lng !== null;

  const pathname = usePathname();
  const searchParams = useSearchParams();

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

  // ✅ مسیر برگشت: همین صفحه‌ای که الان هستی (با query فعلی)
  const returnTo = useMemo(() => {
    const qs = searchParams?.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  // ✅ اگر url دستی پاس نشده بود، خودمون یک لینک درست بسازیم
  const href = useMemo(() => {
    if (url && url.trim()) return url;

    const qs = new URLSearchParams();
    qs.set("to", returnTo);

    if (hasLocation) {
      qs.set("lat", String(lat));
      qs.set("lng", String(lng));
    }

    // ✅ دیفالت شما
    return `/AddEvent/location-picker?${qs.toString()}`;
  }, [url, returnTo, hasLocation, lat, lng]);

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        موقعیت روی نقشه <span className="text-red-500">*</span>
      </label>

      <div className="w-full h-40 rounded-xl overflow-hidden border border-gray-200 relative">
        {hasLocation ? (
            <MapView
              key={hasLocation ? `${lat}-${lng}` : "no-location"}  // ✅ اضافه کن
              mapStyle="/map-styles/persianv1.json"
              style={{ width: "100%", height: "100%", direction: "ltr" }}
              initialViewState={{
                latitude: lat!,
                longitude: lng!,
                zoom: 15,
              }}
              interactive={false}
            >

            <Marker latitude={lat!} longitude={lng!} anchor="bottom">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-10 h-10 drop-shadow-xl">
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

      <Link
        href={href}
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
