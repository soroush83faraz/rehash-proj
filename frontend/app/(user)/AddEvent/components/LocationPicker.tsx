"use client";

import Link from "next/link";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { MapPin } from "lucide-react";
import {
  OFFLINE_TILES,
  tileUrlFor,
  TILE_ATTRIB,
} from "@/components/map/mapShared";

type Props = {
  lat: number | null;
  lng: number | null;
  error?: string;
  url?: string; // optional override
  bare?: boolean; // render just the map + link (no card/title) for inline flow
};

export default function LocationPicker({ lat, lng, error, url, bare }: Props) {
  const hasLocation = lat !== null && lng !== null;

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // static (non-interactive) Leaflet preview centered on the chosen point
  useEffect(() => {
    if (!hasLocation || !containerRef.current) return;
    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center: [lat!, lng!],
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
      });
      tileLayerRef.current = L.tileLayer(tileUrlFor(resolvedTheme === "dark"), {
        maxZoom: 20,
        attribution: TILE_ATTRIB,
        subdomains: OFFLINE_TILES ? "" : "abcd",
        crossOrigin: true,
      }).addTo(map);
      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 60);
    } else {
      mapRef.current.setView([lat!, lng!], 15);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLocation, lat, lng]);

  // tear down when the location is cleared / on unmount
  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    []
  );

  // keep tiles in sync with theme
  useEffect(() => {
    if (!OFFLINE_TILES && tileLayerRef.current) {
      tileLayerRef.current.setUrl(tileUrlFor(resolvedTheme === "dark"));
    }
  }, [resolvedTheme]);

  // مسیر برگشت: همین صفحه‌ای که الان هستی (با query فعلی)
  const returnTo = useMemo(() => {
    const qs = searchParams?.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  // اگر url دستی پاس نشده بود، خودمون یک لینک درست بسازیم
  const href = useMemo(() => {
    if (url && url.trim()) return url;
    const qs = new URLSearchParams();
    qs.set("to", returnTo);
    if (hasLocation) {
      qs.set("lat", String(lat));
      qs.set("lng", String(lng));
    }
    return `/AddEvent/location-picker?${qs.toString()}`;
  }, [url, returnTo, hasLocation, lat, lng]);

  return (
    <Wrapper bare={bare}>
      <div className="relative h-40 w-full overflow-hidden rounded-xl border border-line bg-map-base">
        {hasLocation ? (
          <>
            {/* z-0 + isolate keeps Leaflet panes contained inside the preview box */}
            <div ref={containerRef} className="absolute inset-0 z-0 isolate" />
            {/* fixed center pin (map is non-interactive → center == the point) */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full">
              <MapPin
                className="h-9 w-9 text-navy-900 drop-shadow-xl dark:text-accent"
                fill="currentColor"
                strokeWidth={1.5}
              />
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-canvas text-sm text-content-muted">
            <MapPin className="h-6 w-6" />
            موقعیتی انتخاب نشده
          </div>
        )}
      </div>

      <Link
        href={href}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-center text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
      >
        <MapPin className="h-4 w-4" />
        انتخاب موقعیت روی نقشه
      </Link>

      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </Wrapper>
  );
}

function Wrapper({ bare, children }: { bare?: boolean; children: React.ReactNode }) {
  if (bare) return <>{children}</>;
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5 shadow-elev-1">
      <h2 className="mb-3 text-subhead font-semibold text-content">
        کجا؟ <span className="text-danger">*</span>
      </h2>
      {children}
    </section>
  );
}
