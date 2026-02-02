"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import maplibregl from "maplibre-gl";

import {
  Button,
  Divider,
  Input,
  Listbox,
  ListboxItem,
} from "@heroui/react";
import { Search, X } from "lucide-react";

const DEFAULT_VIEW = {
  latitude: 35.7195,
  longitude: 51.4078,
  zoom: 14,
};

type GeocodeResult = {
  id: string;
  name: string; // short name
  lat: number;
  lng: number;
  bbox?: [number, number, number, number];
  distanceKm?: number;
  raw?: any; // includes fullFaAddress, etc.
};

function RedPin({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ filter: "drop-shadow(0px 2px 4px rgba(0,0,0,0.25))" }}
    >
      <path
        d="M12 2c-3.86 0-7 3.14-7 7 0 5.25 6.03 12.56 6.28 12.87.38.46 1.06.46 1.44 0C12.97 21.56 19 14.25 19 9c0-3.86-3.14-7-7-7z"
        fill="#ef4444"
      />
      <circle cx="12" cy="9" r="2.6" fill="#fff" />
    </svg>
  );
}

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  // Haversine
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function getPersianFullAddress(details: any, fallback?: string | null) {
  // اگر display_name فارسی داشت
  const dn = details?.display_name;
  if (typeof dn === "string" && /[اآبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی]/.test(dn)) {
    return dn;
  }

  // اگر address array دارد
  const addrArr = Array.isArray(details?.address) ? details.address : [];
  const parts = addrArr
    .map((x: any) => x?.localname)
    .filter((x: any) => typeof x === "string" && x.trim());

  if (parts.length > 0) return parts.join("، ");

  if (fallback && typeof fallback === "string") return fallback;

  return null;
}

export default function LocationPickerFullscreen() {
  const router = useRouter();
  const mapRef = useRef<maplibregl.Map | null>(null);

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
    router.push(`/AddEvent?lat=${center.lat}&lng=${center.lng}&fromPicker=1`);
  };

  // -----------------------------
  // Search (places only)
  // -----------------------------
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery, 350);

  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const placesAbortRef = useRef<AbortController | null>(null);

  // place details bottomsheet
  const [isPlaceSheetOpen, setIsPlaceSheetOpen] = useState(false);
  const [activePlace, setActivePlace] = useState<GeocodeResult | null>(null);
  const [activePlaceDetails, setActivePlaceDetails] = useState<any | null>(null);
  const [isLoadingPlaceDetails, setIsLoadingPlaceDetails] = useState(false);

  const flyTo = (lng: number, lat: number, zoom = 15) => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: [lng, lat],
      zoom,
      speed: 2,
      curve: 1.42,
      essential: true,
    });
  };

  const clearSearch = () => {
    setSearchQuery("");
    setPlacesError(null);
    setPlaceResults([]);
    // overlay را نمی‌بندیم؛ فقط از حالت search خارج می‌شویم و markerها حذف می‌شوند
  };

  const searchBarLabel = useMemo(() => {
    const q = searchQuery.trim();
    return q ? q : "جست‌وجو";
  }, [searchQuery]);

  // live search (debounced)
  useEffect(() => {
    const q = debouncedQuery.trim();

    if (q.length < 2) {
      setPlaceResults([]);
      setPlacesError(null);
      setIsSearchingPlaces(false);
      return;
    }

    // abort previous
    if (placesAbortRef.current) placesAbortRef.current.abort();
    const ac = new AbortController();
    placesAbortRef.current = ac;

    const run = async () => {
      try {
        setIsSearchingPlaces(true);
        setPlacesError(null);

        // نکته مهم: نتایج را از API می‌گیریم و خودمان بر اساس فاصله به مرکز فعلی sort می‌کنیم
        // اگر API خودت داخلش viewbox هم پشتیبانی می‌کند، می‌توانی در query اضافه کنی.
        const url = `/api/geocode?q=${encodeURIComponent(q)}&countrycodes=ir&limit=20`;
        const res = await fetch(url, { signal: ac.signal });

        if (!res.ok) {
          const t = await res.text();
          console.error("Geocode failed:", res.status, t);
          setPlacesError("خطا در دریافت نتایج مکان");
          setPlaceResults([]);
          return;
        }

        const json = await res.json();
        const data: GeocodeResult[] = Array.isArray(json?.data) ? json.data : [];

        const ref = { lat: center.lat, lng: center.lng };

        // شعاع محدودسازی (برای اینکه نتایج شهرهای دور نیاید)
        // اگر می‌خواهی سخت‌گیرتر شود: 15km یا 10km
        const MAX_RADIUS_KM = 35;

        const normalized = data
          .map((x) => {
            const shortName =
              (x.raw?.name_fa as string) ||
              (x.raw?.localname as string) ||
              (x.raw?.name as string) ||
              x.name;

            const fullFaAddress =
              (x.raw?.display_name_fa as string) ||
              (x.raw?.display_name as string) ||
              x.name;

            const d = distanceKm(ref, { lat: x.lat, lng: x.lng });

            return {
              ...x,
              name: shortName, // ✅ اسم کوتاه
              raw: { ...(x.raw ?? {}), fullFaAddress },
              distanceKm: d,
            };
          })
          .filter((x) => Number.isFinite(x.distanceKm))
          .filter((x) => (x.distanceKm as number) <= MAX_RADIUS_KM)
          .sort((a, b) => (a.distanceKm as number) - (b.distanceKm as number))
          .slice(0, 12);

        setPlaceResults(normalized);
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        console.error("Geocode error:", e);
        setPlacesError("مشکلی در ارتباط با سرور پیش آمد");
        setPlaceResults([]);
      } finally {
        setIsSearchingPlaces(false);
      }
    };

    run();
    // عمداً center را در deps گذاشتیم تا وقتی کاربر جای دیگری رفت، مرتب‌سازی نزدیک‌ترین‌ها درست شود
  }, [debouncedQuery, center.lat, center.lng]);

  const handleEnter = () => {
    const first = placeResults[0];
    if (!first) return;
    flyTo(first.lng, first.lat, 16);
    setIsSearchOpen(false);
  };

  const onSelectPlace = async (place: GeocodeResult) => {
    // ✅ از همان ابتدا title فقط اسم باشد
    const shortName =
      (place.raw?.name_fa as string) ||
      (place.raw?.localname as string) ||
      (place.raw?.name as string) ||
      place.name;

    setActivePlace({ ...place, name: shortName });
    setIsPlaceSheetOpen(true);
    setActivePlaceDetails(null);
    setIsLoadingPlaceDetails(true);

    try {
      const res = await fetch(
        `/api/geocode/details?place_id=${encodeURIComponent(place.id)}`
      );
      if (!res.ok) {
        const t = await res.text();
        console.error("Place details failed:", res.status, t);
        setActivePlaceDetails({ error: "خطا در دریافت جزئیات مکان" });
        return;
      }
      const json = await res.json();
      setActivePlaceDetails(json?.data ?? json);
    } catch (e) {
      console.error("Place details error:", e);
      setActivePlaceDetails({ error: "مشکلی در ارتباط با سرور پیش آمد" });
    } finally {
      setIsLoadingPlaceDetails(false);
    }
  };

  const friendlyPlaceMeta = useMemo(() => {
    if (!activePlaceDetails || activePlaceDetails?.error) return null;

    const cat = activePlaceDetails?.category || activePlaceDetails?.class;
    const type = activePlaceDetails?.type;
    const country = activePlaceDetails?.country_code?.toUpperCase?.();
    const importance = activePlaceDetails?.importance;

    const out: { label: string; value: string }[] = [];

    if (cat) out.push({ label: "دسته", value: String(cat) });
    if (type) out.push({ label: "نوع", value: String(type) });
    if (country) out.push({ label: "کشور", value: String(country) });
    if (typeof importance === "number")
      out.push({ label: "اهمیت", value: importance.toFixed(2) });

    return out.slice(0, 4);
  }, [activePlaceDetails]);

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <div className="w-screen h-screen relative">
      <MapView
        initialViewState={initialViewState}
        onMove={handleMove}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
        onLoad={(e) => {
          mapRef.current = e?.target ?? null;
        }}
      >
        {/* Red markers for search results */}
        {placeResults.map((p) => (
          <Marker
            key={`place-${p.id}`}
            longitude={p.lng}
            latitude={p.lat}
            anchor="bottom"
          >
            <div
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                void onSelectPlace(p);
              }}
              title={(p.raw?.fullFaAddress as string) ?? p.name}
            >
              {/* label */}
              <div className="flex flex-col items-center gap-1 -mb-1">
                <div
                  className="
                    max-w-[150px]
                    px-2 py-1
                    rounded-full
                    bg-white
                    border border-gray-200
                    shadow-sm
                    text-[11px]
                    text-gray-800
                    whitespace-nowrap
                    overflow-hidden
                    text-ellipsis
                    text-right
                  "
                  style={{ direction: "rtl", unicodeBidi: "plaintext" }}
                >
                  {p.name}
                </div>
                <RedPin />
              </div>
            </div>
          </Marker>
        ))}
      </MapView>

      {/* FIXED MARKER IN CENTER */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full z-10">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-16 h-16 drop-shadow-xl"
        >
          <path
            fill="#009E67"
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
          />
          <circle cx="12" cy="9" r="3" fill="white" />
        </svg>
      </div>

      <button
        onClick={confirm}
        className="
          absolute bottom-6 left-1/2 -translate-x-1/2 z-20
          w-[90%] py-3 rounded-xl
          bg-blue-600 text-white text-sm font-semibold
        "
      >
        تایید موقعیت
      </button>

      {/* Bottom Search Bar (rounded-full) */}
      <div className="fixed left-0 right-0 top-4 z-30 px-4 rtl">
        <div className="w-full max-w-xl mx-auto">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="
                w-full
                bg-white/95 backdrop-blur
                shadow-xl
                rounded-full
                px-4 py-3
                flex items-center gap-3
                border border-gray-200
              "
            >
              <div className="shrink-0">
                <Search className="w-5 h-5 text-gray-500" />
              </div>

              <div className="flex-1 text-right min-w-0">
                <div
                  className="text-sm text-gray-900 font-medium whitespace-nowrap overflow-hidden text-ellipsis"
                  style={{ direction: "rtl", unicodeBidi: "plaintext" }}
                >
                  {searchBarLabel}
                </div>
                {/* <div className="text-[11px] text-gray-500">
                  جستجوی عمومی (مکان‌ها)
                </div> */}
              </div>
            </button>

            {/* clear (X) */}
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearSearch();
                }}
                className="
                  absolute left-3 top-1/2 -translate-y-1/2
                  w-8 h-8
                  rounded-full
                  flex items-center justify-center
                  hover:bg-gray-100
                "
                aria-label="پاک کردن"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Search Overlay Page */}
      <div
        className={[
          "fixed inset-0 z-[70] bg-white rtl",
          "transition-all duration-200",
          isSearchOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
      >
        {/* Top bar */}
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2">
            <Button
              isIconOnly
              radius="full"
              variant="flat"
              onPress={() => setIsSearchOpen(false)}
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </Button>

            <div className="flex-1">
              <Input
                radius="full"
                size="lg"
                variant="bordered"
                placeholder="جستجوی مکان..."
                value={searchQuery}
                onValueChange={setSearchQuery}
                startContent={<Search className="w-5 h-5 text-gray-500" />}
                endContent={
                  searchQuery.trim() ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="p-1 rounded-full hover:bg-gray-100"
                      aria-label="پاک کردن"
                    >
                      <X className="w-4 h-4 text-gray-600" />
                    </button>
                  ) : null
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleEnter();
                  }
                }}
              />
            </div>
          </div>

          <Divider className="my-4" />
        </div>

        {/* Results */}
        <div
          className="px-4 pb-6 overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 110px)" }}
        >
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">
              {searchQuery.trim().length < 2
                ? "برای شروع، حداقل ۲ حرف تایپ کن."
                : isSearchingPlaces
                ? "در حال جستجو..."
                : placesError
                ? placesError
                : `نتایج نزدیک شما: ${placeResults.length}`}
            </div>

            {placeResults.length > 0 && (
              <div className="text-[11px] text-gray-500">
                همه نتایج روی نقشه با پین قرمز نمایش داده می‌شوند.
              </div>
            )}
          </div>

          <Divider className="my-3" />

          {placeResults.length > 0 && (
            <Listbox aria-label="نتایج مکان" selectionMode="single">
              {placeResults.map((p) => (
                <ListboxItem
                  key={`pl-${p.id}`}
                  textValue={p.name}
                  className="py-3"
                  onClick={() => {
                    flyTo(p.lng, p.lat, 16);
                    setIsSearchOpen(false);
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 pt-1">
                      <RedPin size={26} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="font-semibold text-sm text-gray-900 whitespace-nowrap overflow-hidden text-ellipsis text-right"
                        style={{ direction: "rtl", unicodeBidi: "plaintext" }}
                      >
                        {p.name}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1">
                        {(p.distanceKm ?? 0).toFixed(1)} کیلومتر تا مرکز فعلی
                      </div>
                    </div>
                  </div>
                </ListboxItem>
              ))}
            </Listbox>
          )}

          {searchQuery.trim().length >= 2 &&
            !isSearchingPlaces &&
            placeResults.length === 0 &&
            !placesError && (
              <div className="text-sm text-gray-600">
                نتیجه‌ای نزدیک مرکز فعلی پیدا نشد.
              </div>
            )}
        </div>
      </div>

      {/* Place Details BottomSheet */}
      {/* از component خودت استفاده می‌کنیم؛ اگر مسیرش فرق دارد، import را اصلاح کن */}
      {/* eslint-disable-next-line react/jsx-no-undef */}
      <RehashBottomSheet
        isOpen={isPlaceSheetOpen}
        onClose={() => {
          setIsPlaceSheetOpen(false);
          setActivePlace(null);
          setActivePlaceDetails(null);
        }}
      >
        <div className="rtl text-right space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-gray-900">
                {activePlace?.name || "جزئیات مکان"}
              </h3>

              {/* آدرس فارسی */}
              {activePlaceDetails && !activePlaceDetails?.error && (
                <div className="text-[12px] text-gray-700 leading-6 mt-2">
                  <span className="text-gray-500">آدرس:</span>{" "}
                  {getPersianFullAddress(
                    activePlaceDetails,
                    (activePlace?.raw?.fullFaAddress as string) || null
                  ) || "نامشخص"}
                </div>
              )}
            </div>

            <div className="shrink-0">
              <RedPin size={30} />
            </div>
          </div>

          <Divider />

          {isLoadingPlaceDetails && (
            <div className="text-sm text-gray-600">در حال دریافت جزئیات...</div>
          )}

          {!isLoadingPlaceDetails && activePlaceDetails?.error && (
            <div className="text-sm text-red-500">{activePlaceDetails.error}</div>
          )}

          {!isLoadingPlaceDetails &&
            activePlaceDetails &&
            !activePlaceDetails?.error && (
              <div className="space-y-3">
                {/* متادیتای خلاصه */}
                {friendlyPlaceMeta && friendlyPlaceMeta.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {friendlyPlaceMeta.map((row) => (
                      <div
                        key={row.label}
                        className="p-3 rounded-xl border border-gray-200 bg-white"
                      >
                        <div className="text-[11px] text-gray-500">
                          {row.label}
                        </div>
                        <div className="text-sm font-semibold text-gray-900 mt-1">
                          {row.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-3 rounded-xl border border-gray-200 bg-gray-50 text-[11px] text-gray-600 leading-6">
                  برای انتخاب این موقعیت، می‌توانی همینجا «رفتن روی نقشه» را بزنی و
                  سپس «تایید موقعیت» پایین صفحه را انتخاب کنی.
                </div>
              </div>
            )}

          <Divider />

          <div className="flex gap-3">
            <Button
              fullWidth
              variant="flat"
              onPress={() => setIsPlaceSheetOpen(false)}
            >
              بستن
            </Button>

            {activePlace && (
              <Button
                fullWidth
                color="success"
                onPress={() => {
                  flyTo(activePlace.lng, activePlace.lat, 16);
                  setIsPlaceSheetOpen(false);
                }}
              >
                رفتن روی نقشه
              </Button>
            )}
          </div>
        </div>
      </RehashBottomSheet>
    </div>
  );
}

/**
 * IMPORTANT:
 * این کامپوننت را باید از پروژه خودت import کنی.
 * اگر فایل‌ات مسیر دیگری دارد، بالای فایل import را اضافه کن.
 */
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
