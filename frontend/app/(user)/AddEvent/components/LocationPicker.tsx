"use client";

import Link from "next/link";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";
import { useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { MapPin } from "lucide-react";
import RehashLabel from "@/components/ui/typography/RehashLabel";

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
    <section className="bg-surface rounded-2xl p-4 border border-line">
      <RehashLabel required>موقعیت روی نقشه</RehashLabel>

      <div className="w-full h-40 rounded-xl overflow-hidden border border-line relative">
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
              <MapPin className="w-9 h-9 text-location drop-shadow-xl" fill="currentColor" strokeWidth={1.5} />
            </Marker>
          </MapView>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-canvas text-content-muted text-sm">
            <MapPin className="w-6 h-6" />
            موقعیتی انتخاب نشده
          </div>
        )}
      </div>

      <Link
        href={href}
        className="
          mt-3 w-full flex items-center justify-center gap-2 text-center
          bg-accent text-on-accent py-2.5 rounded-xl text-sm font-semibold
          hover:opacity-90 transition-opacity
        "
      >
        <MapPin className="w-4 h-4" />
        انتخاب موقعیت روی نقشه
      </Link>

      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </section>
  );
}
