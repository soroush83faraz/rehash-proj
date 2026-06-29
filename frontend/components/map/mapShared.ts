// Shared map config + place-formatting helpers used by the main map and the
// AddEvent location picker. Keyless CARTO basemaps (no WebGL, Leaflet raster).

export const OFFLINE_TILES = process.env.NEXT_PUBLIC_OFFLINE_TILES === "1";

/** Light = CARTO Voyager (cased, readable roads). Dark = CARTO Positron (light_all),
 *  recolored to a deep navy by the `html.dark .leaflet-tile` CSS filter in globals.css
 *  (Dark Matter's pure black can't be tinted to navy; inverted Positron can). */
export const tileUrlFor = (dark: boolean) =>
  OFFLINE_TILES
    ? "/tiles/{z}/{x}/{y}.png"
    : dark
      ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

export const TILE_ATTRIB = OFFLINE_TILES
  ? "© OpenStreetMap"
  : "© OpenStreetMap, © CARTO";

export const TILE_OPTS = {
  maxZoom: 20,
  subdomains: (OFFLINE_TILES ? "" : "abcd") as string,
  keepBuffer: 4,
  updateWhenIdle: false,
  crossOrigin: true as const,
  attribution: TILE_ATTRIB,
};

// ---- place formatting (search results) ----

export const CATEGORY_META: Record<string, { icon: string; label: string }> = {
  "leisure/park": { icon: "🌳", label: "بوستان" },
  "leisure/garden": { icon: "🌳", label: "باغ" },
  "leisure/pitch": { icon: "🏟️", label: "زمین ورزشی" },
  "leisure/sports_centre": { icon: "🏟️", label: "مجموعه ورزشی" },
  leisure: { icon: "🌳", label: "تفریحی" },
  "amenity/cafe": { icon: "☕", label: "کافه" },
  "amenity/restaurant": { icon: "🍽️", label: "رستوران" },
  "amenity/fast_food": { icon: "🍔", label: "فست‌فود" },
  "amenity/hospital": { icon: "🏥", label: "بیمارستان" },
  "amenity/pharmacy": { icon: "💊", label: "داروخانه" },
  "amenity/school": { icon: "🏫", label: "مدرسه" },
  "amenity/university": { icon: "🎓", label: "دانشگاه" },
  "amenity/place_of_worship": { icon: "🕌", label: "مکان مذهبی" },
  "amenity/bank": { icon: "🏦", label: "بانک" },
  amenity: { icon: "📌", label: "" },
  "tourism/museum": { icon: "🏛️", label: "موزه" },
  "tourism/hotel": { icon: "🏨", label: "هتل" },
  "tourism/attraction": { icon: "📷", label: "جاذبه" },
  tourism: { icon: "📷", label: "گردشگری" },
  shop: { icon: "🛍️", label: "فروشگاه" },
  highway: { icon: "🛣️", label: "خیابان" },
  place: { icon: "📍", label: "محل" },
  building: { icon: "🏢", label: "ساختمان" },
};

export function placeMeta(raw: any): { icon: string; label: string } {
  const cat = raw?.category ?? raw?.class ?? "";
  const type = raw?.type ?? "";
  return (
    CATEGORY_META[`${cat}/${type}`] ??
    CATEGORY_META[cat] ?? { icon: "📍", label: "" }
  );
}

export function placeSecondary(raw: any): string {
  const a = raw?.address ?? {};
  const locality =
    a.suburb || a.neighbourhood || a.city_district || a.quarter || a.village || "";
  const city = a.city || a.town || a.municipality || a.county || "";
  const parts = [locality, city].filter(Boolean);
  return parts.filter((v: string, i: number) => parts.indexOf(v) === i).join("، ");
}

export function faDistance(km?: number): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000).toLocaleString("fa-IR")} متر`;
  if (km < 10)
    return `${km.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} کیلومتر`;
  return `${Math.round(km).toLocaleString("fa-IR")} کیلومتر`;
}

export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
