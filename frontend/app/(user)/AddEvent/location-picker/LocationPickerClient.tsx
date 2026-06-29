// Location picker — Leaflet (DOM raster tiles, no WebGL), keyless CARTO basemaps.
// Migrated off maplibre-gl (WebGL) to match the main map. The selection model is
// the fixed center pin: pan the map so the pin lands on the spot, then confirm.
// Returns to `?to=` with `?fromPicker=1&lat&lng` (contract preserved).
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import L from "leaflet";
import { useTheme } from "next-themes";
import { Button, Input } from "@heroui/react";
import { Search, X, MapPin, Check } from "lucide-react";

import {
  OFFLINE_TILES,
  tileUrlFor,
  TILE_ATTRIB,
  placeMeta,
  placeSecondary,
  faDistance,
  distanceKm,
} from "@/components/map/mapShared";

const DEFAULT_VIEW = { lat: 35.7195, lng: 51.4078, zoom: 14 };

type GeocodeResult = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  bbox?: [number, number, number, number];
  distanceKm?: number;
  raw?: any;
};

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export default function LocationPickerFullscreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const returnTo = searchParams.get("to") || "/";

  const initialLat = Number(searchParams.get("lat"));
  const initialLng = Number(searchParams.get("lng"));
  const startLat =
    Number.isFinite(initialLat) && initialLat !== 0 ? initialLat : DEFAULT_VIEW.lat;
  const startLng =
    Number.isFinite(initialLng) && initialLng !== 0 ? initialLng : DEFAULT_VIEW.lng;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  // live center (drives the distance reference for search); updated on moveend
  const [center, setCenter] = useState({ lat: startLat, lng: startLng });

  // ---- create the Leaflet map once (no WebGL) ----
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [startLat, startLng],
      zoom: DEFAULT_VIEW.zoom,
      zoomControl: false,
      attributionControl: true,
    });
    tileLayerRef.current = L.tileLayer(tileUrlFor(resolvedTheme === "dark"), {
      maxZoom: 20,
      attribution: TILE_ATTRIB,
      subdomains: OFFLINE_TILES ? "" : "abcd",
      keepBuffer: 4,
      updateWhenIdle: false,
      crossOrigin: true,
    }).addTo(map);
    map.on("moveend", () => {
      const c = map.getCenter();
      setCenter({ lat: c.lat, lng: c.lng });
    });
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 60);
    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- keep tiles in sync with theme ----
  useEffect(() => {
    if (!OFFLINE_TILES && tileLayerRef.current) {
      tileLayerRef.current.setUrl(tileUrlFor(resolvedTheme === "dark"));
    }
  }, [resolvedTheme]);

  const flyTo = (lng: number, lat: number, zoom = 16) =>
    mapRef.current?.flyTo([lat, lng], zoom, { duration: 0.8 });

  const confirm = () => {
    const c = mapRef.current?.getCenter();
    const lat = c ? c.lat : center.lat;
    const lng = c ? c.lng : center.lng;
    const url = new URL(returnTo, window.location.origin);
    url.searchParams.set("fromPicker", "1");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lng", String(lng));
    router.push(url.toString());
  };

  // ---- search (places) ----
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchQuery, setActiveSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery, 350);
  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const placesAbortRef = useRef<AbortController | null>(null);

  const clearSearch = () => {
    setSearchQuery("");
    setActiveSearchQuery("");
    setPlaceResults([]);
    placesAbortRef.current?.abort();
  };

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 2) {
      setPlaceResults([]);
      setIsSearchingPlaces(false);
      setActiveSearchQuery("");
      return;
    }
    setActiveSearchQuery(q);
    placesAbortRef.current?.abort();
    const ac = new AbortController();
    placesAbortRef.current = ac;
    (async () => {
      try {
        setIsSearchingPlaces(true);
        let vb = "";
        const map = mapRef.current;
        if (map) {
          const b = map.getBounds();
          vb = `&viewbox=${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}`;
        }
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(q)}&countrycodes=ir&limit=8${vb}`,
          { signal: ac.signal }
        );
        if (!res.ok) {
          setPlaceResults([]);
          return;
        }
        const json = await res.json();
        const data: GeocodeResult[] = Array.isArray(json?.data) ? json.data : [];
        const ref = { lat: center.lat, lng: center.lng };
        const withDist = data
          .map((x) => {
            const full =
              (x.raw?.display_name_fa as string) ||
              (x.raw?.display_name as string) ||
              x.name;
            const shortName =
              (x.raw?.name_fa as string) ||
              (x.raw?.localname as string) ||
              (x.raw?.name as string) ||
              String(full).split("،")[0]?.trim() ||
              x.name;
            return {
              ...x,
              name: shortName,
              raw: { ...(x.raw ?? {}), fullFaAddress: full },
              distanceKm: distanceKm(ref, { lat: x.lat, lng: x.lng }),
            };
          })
          .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
        setPlaceResults(withDist);
      } catch (e: any) {
        if (e?.name !== "AbortError") setPlaceResults([]);
      } finally {
        setIsSearchingPlaces(false);
      }
    })();
  }, [debouncedQuery, center.lat, center.lng]);

  const onSelectPlace = (p: GeocodeResult) => {
    // center the map on the result → the fixed center pin lands on it
    if (p.bbox && mapRef.current) {
      mapRef.current.fitBounds(
        [
          [p.bbox[1], p.bbox[0]],
          [p.bbox[3], p.bbox[2]],
        ],
        { maxZoom: 17, padding: [48, 48] }
      );
    } else {
      flyTo(p.lng, p.lat, 16);
    }
    setIsSearchOpen(false);
  };

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Leaflet canvas — z-0 + isolate keeps its panes from painting over overlays */}
      <div ref={containerRef} className="absolute inset-0 z-0 isolate bg-map-base" />

      {/* fixed center pin = the selection target */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full">
        <MapPin
          className="h-12 w-12 text-navy-900 drop-shadow-xl dark:text-accent"
          fill="currentColor"
          strokeWidth={1.5}
        />
        {/* ground dot under the pin tip for precise placement */}
        <span
          aria-hidden
          className="absolute left-1/2 top-full h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy-900/70 dark:bg-accent/70"
        />
      </div>

      {/* search bar (top) */}
      <div className="fixed inset-x-0 top-4 z-30 px-4" dir="rtl">
        <div className="mx-auto flex h-12 w-full max-w-xl items-center gap-3 rounded-full border border-line bg-surface/90 px-4 shadow-elev-2 backdrop-blur">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Search className="h-5 w-5 shrink-0 text-content-muted" />
            <span className="min-w-0 flex-1 truncate text-right text-body text-content">
              {activeSearchQuery || "جستجوی مکان، آدرس، محله…"}
            </span>
          </button>
          {activeSearchQuery && (
            <Button isIconOnly radius="full" size="sm" variant="light" onPress={clearSearch}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* confirm bar (bottom) */}
      <div className="fixed inset-x-0 bottom-0 z-20 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <div className="mx-auto w-full max-w-xl">
          <Button
            fullWidth
            color="primary"
            size="lg"
            className="font-display font-bold shadow-elev-3"
            startContent={<Check className="h-5 w-5" />}
            onPress={confirm}
          >
            تایید این موقعیت
          </Button>
        </div>
      </div>

      {/* search overlay */}
      <div
        className={`fixed inset-0 z-[70] bg-canvas transition-opacity duration-200 ${
          isSearchOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        dir="rtl"
      >
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2">
            <Button
              isIconOnly
              radius="full"
              variant="flat"
              onPress={() => setIsSearchOpen(false)}
              aria-label="بستن"
            >
              <X className="h-5 w-5" />
            </Button>
            <Input
              autoFocus
              radius="full"
              size="lg"
              variant="bordered"
              placeholder="جستجوی مکان، آدرس، محله…"
              value={searchQuery}
              onValueChange={setSearchQuery}
              startContent={<Search className="h-5 w-5 text-content-muted" />}
            />
          </div>

          <div className="mt-4">
            {isSearchingPlaces && (
              <p className="px-2 text-caption text-content-muted">در حال جستجو…</p>
            )}
            {!isSearchingPlaces && placeResults.length === 0 && activeSearchQuery && (
              <p className="px-2 text-caption text-content-muted">نتیجه‌ای پیدا نشد.</p>
            )}
            {placeResults.length > 0 && (
              <ul className="space-y-1">
                {placeResults.map((p) => {
                  const meta = placeMeta(p.raw);
                  const secondary = [placeSecondary(p.raw), meta.label]
                    .filter(Boolean)
                    .join(" · ");
                  const dist = faDistance(p.distanceKm);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPlace(p)}
                        className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-right transition-colors hover:bg-content/5"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-haze text-lg">
                          {meta.icon}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-subhead font-semibold text-content">
                              {p.name}
                            </span>
                            {dist && (
                              <span className="shrink-0 text-micro text-content-muted">
                                {dist}
                              </span>
                            )}
                          </span>
                          {secondary && (
                            <span className="truncate text-caption text-content-muted">
                              {secondary}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
