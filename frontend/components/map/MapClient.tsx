// components/map/MapClient.tsx — Leaflet (DOM raster tiles, no WebGL), keyless OSM
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import L from "leaflet";
import { Button, RangeCalendar, Divider, Input } from "@heroui/react";
import { CalendarDate } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import { useTheme } from "next-themes";
import { SlidersHorizontal, Search, X, LocateFixed, ListFilter } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useActivitiesStore, ensureActivities } from "@/store/activities";
import { useMapFilters } from "@/store/mapFilters";
import type { ActivityCategory, MemberFilter, Event } from "@/types/event";
export type { ActivityCategory, MemberFilter, Event };

import EventWrapper from "../ui/cards/EventCardWrapper";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import BottomSheet from "../ui/drawer/RehashBottomSheetScrollable";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import NearbyActivitiesDynamic from "../NearbyActivitiesDynamic";
import FilterChip from "@/components/ui/forms/FilterChip";
import CategoryTabs from "@/components/ui/forms/CategoryTabs";
import FilterToggleRow from "@/components/ui/forms/FilterToggleRow";
import MapCategoryPicker from "./MapCategoryPicker";
import {
  OFFLINE_TILES,
  tileUrlFor,
  TILE_ATTRIB,
  placeMeta,
  placeSecondary,
  faDistance,
  distanceKm,
} from "./mapShared";

const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09;
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15;
  if (zoom >= 10) return 0.4;
  return 5;
};

// --- map events-fetch tuning ---
const EVENTS_DEBOUNCE_MS = 350;      // wait until the user stops moving before fetching
const RADIUS_PAD = 1.4;              // fetch a bit wider than the viewport so small pans need no refetch
const MOVE_REFETCH_FRACTION = 0.5;   // refetch once the center leaves ~half the loaded radius
const MIN_FETCH_ZOOM = 6;            // below this the area is too broad to usefully fetch

type DateFilter = { from?: string; to?: string } | null;
type GeocodeResult = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  bbox?: [number, number, number, number]; // [west, south, east, north]
  raw?: any;
  distanceKm?: number;
};

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

/** Event pin rendered (via createRoot) into a Leaflet divIcon element. */
function EventPin({ activityId, active }: { activityId?: string; active: boolean }) {
  return (
    <div className="flex cursor-pointer flex-col items-center gap-0.5">
      <div
        className={`relative flex items-center justify-center rounded-full border-[3px] border-white bg-accent shadow-[0_4px_10px_rgba(8,17,40,0.4)] transition-transform ${
          active ? "h-11 w-11 scale-105" : "h-9 w-9"
        }`}
      >
        {activityId && (
          <ActivityIcon type={activityId as any} className="h-5 w-5 text-navy-900" />
        )}
      </div>
      <span
        aria-hidden
        className="rounded-full"
        style={{
          width: active ? 18 : 12,
          height: 5,
          background: "var(--location)",
          opacity: active ? 0.7 : 0.45,
        }}
      />
    </div>
  );
}

export default function MapClient() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { resolvedTheme } = useTheme();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<{ marker: L.Marker; root: Root }[]>([]);
  const placeMarkerRef = useRef<L.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const [events, setEvents] = useState<Event[]>([]);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

  // activities catalog comes from the persisted store (cached in localStorage)
  const activitiesByCategory = useActivitiesStore((s) => s.byCategory);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    null
  );

  // applied filters + camera live in a module-level store so the map returns
  // EXACTLY as it was left after navigating away (independent from /my-events).
  // Category and specific activities stay mutually exclusive (handled in the store).
  const currentCenter = useMapFilters((s) => s.camera);
  const selectedActivities = useMapFilters((s) => s.activities);
  const selectedType = useMapFilters((s) => s.type);
  const excludePast = useMapFilters((s) => s.excludePast);
  const memberFilter = useMapFilters((s) => s.memberFilter);
  const isHostOnly = useMapFilters((s) => s.isHostOnly);
  const activeDateFilter = useMapFilters((s) => s.dateFilter);
  const setCategory = useMapFilters((s) => s.setCategory);
  const applySheet = useMapFilters((s) => s.applySheet);

  const [isNearbyOpen, setIsNearbyOpen] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  // draft filters (in sheet)
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftExcludePast, setDraftExcludePast] = useState(true);
  const [draftMemberFilter, setDraftMemberFilter] = useState<MemberFilter>("ALL");
  const [draftIsHostOnly, setDraftIsHostOnly] = useState(false);
  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);
  const [filterTab, setFilterTab] = useState<ActivityCategory | "">("");

  // search
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchQuery, setActiveSearchQuery] = useState("");
  const debouncedQuery = useDebouncedValue(searchQuery, 350);
  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const placesAbortRef = useRef<AbortController | null>(null);

  // ---- create the Leaflet map once (no WebGL) ----
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    try {
      // restore the last camera (persists across navigation) — read imperatively
      // so this init effect stays a one-time mount effect.
      const start = useMapFilters.getState().camera;
      const map = L.map(containerRef.current, {
        center: [start.lat, start.lng],
        zoom: start.zoom,
        zoomControl: false,
        attributionControl: true,
        preferCanvas: false,
      });
      tileLayerRef.current = L.tileLayer(tileUrlFor(resolvedTheme === "dark"), {
        maxZoom: 20,
        attribution: TILE_ATTRIB,
        // load faster + fewer blank cells when panning:
        subdomains: OFFLINE_TILES ? "" : "abcd", // CARTO has a–d → 4× parallel
        keepBuffer: 4, // keep more off-screen tiles cached
        updateWhenIdle: false,
        crossOrigin: true,
      }).addTo(map);
      map.on("moveend", () => {
        const c = map.getCenter();
        // write via getState so this one-time effect never closes over a stale setter
        useMapFilters.getState().setCamera({ lat: c.lat, lng: c.lng, zoom: map.getZoom() });
      });
      mapRef.current = map;
      setMapReady(true);
      const t = setTimeout(() => map.invalidateSize(), 60);
      return () => {
        clearTimeout(t);
        map.remove();
        mapRef.current = null;
        setMapReady(false);
      };
    } catch (e) {
      console.error("[map] init failed", e);
      setMapError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- keep tiles in sync with theme (CARTO light_all / dark_all) ----
  useEffect(() => {
    if (!OFFLINE_TILES && tileLayerRef.current) {
      tileLayerRef.current.setUrl(tileUrlFor(resolvedTheme === "dark"));
    }
  }, [resolvedTheme]);

  // ---- user location ----
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30_000 }
    );
  }, []);

  // ---- activities catalog (cached; fetches at most once/day) ----
  useEffect(() => {
    if (accessToken) ensureActivities();
  }, [accessToken]);

  const activityIdToCategory = useMemo(() => {
    const m = new Map<string, ActivityCategory>();
    if (activitiesByCategory) {
      (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) =>
        activitiesByCategory[cat]?.forEach((a) => m.set(a.id, cat))
      );
    }
    return m;
  }, [activitiesByCategory]);

  const groupedActivities = useMemo(() => {
    const groups: Record<ActivityCategory, { id: string; label: string }[]> = {
      SPORTS: [],
      FUN: [],
      INTELLECTUAL: [],
    };
    if (activitiesByCategory) {
      (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) =>
        (activitiesByCategory[cat] ?? []).forEach((a) =>
          groups[cat].push({ id: a.id, label: a.name })
        )
      );
    }
    return groups;
  }, [activitiesByCategory]);

  const tabActivities = useMemo(() => {
    if (!filterTab) {
      return [
        ...groupedActivities.SPORTS,
        ...groupedActivities.FUN,
        ...groupedActivities.INTELLECTUAL,
      ];
    }
    return groupedActivities[filterTab];
  }, [filterTab, groupedActivities]);

  // ---- fetch map events ----
  const fetchEvents = async (lat: number, lng: number, dist: number, signal?: AbortSignal) => {
    try {
      const body: any = {
        location: { lat, long: lng, dist },
        filter: { excludePast },
        pagination: { cursor: 0, limit: 100 },
        fields: ["id", "name", "description", "activity", "location", "startTime", "isMember", "isHost"],
      };
      // category and specific activities are mutually exclusive (specifics win),
      // so we never AND them into a contradictory, empty query.
      if (selectedActivities.length > 0) body.filter.activity = selectedActivities;
      else if (selectedType) body.filter.type = selectedType;
      if (isHostOnly) {
        body.filter.is_host = true;
        body.filter.is_member = true;
      } else if (memberFilter !== "ALL") {
        body.filter.is_member = memberFilter === "MEMBER";
      }
      if (activeDateFilter?.from) body.filter.dateFrom = activeDateFilter.from;
      if (activeDateFilter?.to) body.filter.dateTo = activeDateFilter.to;

      const res = await apiFetch(`/events/search`, {
        method: "POST",
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok) return;
      const data: any[] = await res.json();
      const mapped: Event[] = data
        .filter(
          (e) =>
            e.location &&
            typeof e.location.lat === "number" &&
            typeof e.location.long === "number"
        )
        .map((e) => ({
          id: e.id,
          name: e.name,
          description: e.description ?? null,
          activity: e.activity,
          location: { lat: e.location.lat, long: e.location.long, distance: e.location.distance },
          startTime: e.startTime,
          participantCount: Number.isFinite(e.participantCount) ? e.participantCount : 0,
          maxParticipants: Number.isFinite(e.maxParticipants) ? e.maxParticipants : 0,
          isMember: !!e.isMember,
          isHost: !!(e.isHost ?? e.is_host),
          category: activityIdToCategory.get(e.activity?.id ?? e.activity),
          icon: e.icon ?? undefined,
        }));
      setEvents(mapped);
    } catch {
      /* ignore */
    }
  };

  // Debounce the camera so a flick that fires many "moveend"s becomes one fetch.
  const debouncedCenter = useDebouncedValue(currentCenter, EVENTS_DEBOUNCE_MS);
  const eventsAbortRef = useRef<AbortController | null>(null);
  const lastFetchRef = useRef<{ lat: number; lng: number; dist: number; zoom: number; key: string } | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    const { lat, lng, zoom } = debouncedCenter;
    if (zoom < MIN_FETCH_ZOOM) return; // too zoomed out to fetch usefully

    // Refetch only when filters changed, zoom changed a level, or the center
    // moved beyond ~half the loaded radius — panning within loaded area is free.
    const key = JSON.stringify({
      selectedActivities, selectedType, excludePast, memberFilter, isHostOnly, activeDateFilter,
    });
    const dist = getDistForZoom(zoom) * RADIUS_PAD;
    const last = lastFetchRef.current;
    if (last && last.key === key && Math.abs(zoom - last.zoom) < 1) {
      const movedDeg = Math.hypot(lat - last.lat, lng - last.lng); // degree-space (matches dist units)
      if (movedDeg < last.dist * MOVE_REFETCH_FRACTION) return;
    }

    // Cancel any in-flight search so rapid moves can't pile up or land out of order.
    eventsAbortRef.current?.abort();
    const ac = new AbortController();
    eventsAbortRef.current = ac;
    lastFetchRef.current = { lat, lng, dist, zoom, key };
    fetchEvents(lat, lng, dist, ac.signal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    accessToken,
    debouncedCenter,
    selectedActivities,
    selectedType,
    excludePast,
    memberFilter,
    isHostOnly,
    activeDateFilter,
  ]);

  // ---- sync markers (Leaflet divIcon + createRoot) ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const stale = markersRef.current;
    markersRef.current = [];
    stale.forEach(({ marker, root }) => {
      setTimeout(() => {
        try {
          root.unmount();
        } catch {
          /* noop */
        }
        map.removeLayer(marker);
      }, 0);
    });

    events.forEach((ev) => {
      if (!ev.location) return;
      const icon = L.divIcon({
        className: "rehash-pin",
        html: "<div></div>",
        iconSize: [44, 52],
        iconAnchor: [22, 52],
      });
      const marker = L.marker([ev.location.lat, ev.location.long], { icon }).addTo(map);
      marker.on("click", () => setActiveEventId(ev.id));
      const el = marker.getElement();
      if (el) {
        const root = createRoot(el);
        root.render(<EventPin activityId={ev.activity?.id} active={activeEventId === ev.id} />);
        markersRef.current.push({ marker, root });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, activeEventId, mapReady]);

  useEffect(
    () => () => {
      markersRef.current.forEach(({ marker, root }) => {
        setTimeout(() => {
          try {
            root.unmount();
          } catch {
            /* noop */
          }
          marker.remove();
        }, 0);
      });
      markersRef.current = [];
    },
    []
  );

  // ---- geocode search ----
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
          const bnd = map.getBounds();
          vb = `&viewbox=${bnd.getWest()},${bnd.getSouth()},${bnd.getEast()},${bnd.getNorth()}`;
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
        const ref = userLocation ?? { lat: currentCenter.lat, lng: currentCenter.lng };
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
  }, [debouncedQuery, userLocation, currentCenter.lat, currentCenter.lng]);

  const flyTo = (lng: number, lat: number, zoom = 15) =>
    mapRef.current?.flyTo([lat, lng], zoom, { duration: 0.8 });

  const recenter = () => {
    const loc = userLocation ?? { lat: currentCenter.lat, lng: currentCenter.lng };
    flyTo(loc.lng, loc.lat, 15);
  };

  const onSelectPlace = (p: GeocodeResult) => {
    const map = mapRef.current;
    if (map) {
      if (placeMarkerRef.current) {
        placeMarkerRef.current.remove();
        placeMarkerRef.current = null;
      }
      // fit to the place's bounds when available, else fly to the point
      if (p.bbox) {
        map.fitBounds(
          [
            [p.bbox[1], p.bbox[0]],
            [p.bbox[3], p.bbox[2]],
          ],
          { maxZoom: 16, padding: [48, 48] }
        );
      } else {
        map.flyTo([p.lat, p.lng], 16, { duration: 0.8 });
      }
      // drop a labeled temp pin so the user sees WHERE the result is
      const icon = L.divIcon({
        className: "rehash-place-pin",
        html: '<div style="font-size:30px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))">📍</div>',
        iconSize: [30, 36],
        iconAnchor: [15, 34],
      });
      const m = L.marker([p.lat, p.lng], { icon }).addTo(map);
      m.bindPopup(
        `<div dir="rtl" style="font-weight:700;font-family:inherit">${p.name}</div>`,
        { closeButton: false, offset: [0, -28] }
      ).openPopup();
      placeMarkerRef.current = m;
    }
    setIsSearchOpen(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setActiveSearchQuery("");
    setPlaceResults([]);
    placesAbortRef.current?.abort();
    if (placeMarkerRef.current) {
      placeMarkerRef.current.remove();
      placeMarkerRef.current = null;
    }
  };

  // ---- filter sheet open/apply ----
  const openFilterSheet = () => {
    setDraftActivities(selectedActivities);
    setDraftExcludePast(excludePast);
    setDraftMemberFilter(memberFilter);
    setDraftIsHostOnly(isHostOnly);
    setFilterTab(selectedType || "");
    if (activeDateFilter?.from && activeDateFilter?.to) {
      const f = new Date(activeDateFilter.from);
      const t = new Date(activeDateFilter.to);
      setDraftDateRange({
        start: new CalendarDate(f.getFullYear(), f.getMonth() + 1, f.getDate()),
        end: new CalendarDate(t.getFullYear(), t.getMonth() + 1, t.getDate()),
      });
    } else {
      setDraftDateRange(null);
    }
    setIsFilterSheetOpen(true);
  };

  const applyFilters = () => {
    let dateFilter: DateFilter = null;
    if (draftDateRange?.start && draftDateRange?.end) {
      const from = new Date(
        draftDateRange.start.year,
        draftDateRange.start.month - 1,
        draftDateRange.start.day
      );
      const to = new Date(
        draftDateRange.end.year,
        draftDateRange.end.month - 1,
        draftDateRange.end.day,
        23,
        59,
        59
      );
      dateFilter = { from: from.toISOString(), to: to.toISOString() };
    }
    // applySheet normalizes: specific activities clear the category
    applySheet({
      activities: draftActivities,
      excludePast: draftExcludePast,
      isHostOnly: draftIsHostOnly,
      memberFilter:
        draftIsHostOnly && draftMemberFilter === "NOT_MEMBER" ? "MEMBER" : draftMemberFilter,
      dateFilter,
    });
    setIsFilterSheetOpen(false);
  };

  const clearFilters = () => {
    setDraftActivities([]);
    setDraftExcludePast(true);
    setDraftMemberFilter("ALL");
    setDraftIsHostOnly(false);
    setDraftDateRange(null);
    setFilterTab("");
  };

  const toggleDraftActivity = (id: string) =>
    setDraftActivities((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const controlBtn =
    "flex h-11 w-11 items-center justify-center rounded-full bg-surface text-content shadow-elev-2 border border-line";

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* the Leaflet map canvas — z-0 + isolate so Leaflet's internal panes
          (z-index 200–700) stay contained and never paint over the overlays */}
      <div ref={containerRef} className="absolute inset-0 z-0 isolate bg-map-base" />

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-canvas px-6 text-center">
          <p className="text-body text-content-muted">
            نقشه در این مرورگر بارگذاری نشد. لطفاً صفحه را تازه‌سازی کنید.
          </p>
        </div>
      )}

      {/* ---- Search bar (full width) ---- */}
      {/* md+: pad the trailing edge by the side-rail width so the pill centers
          within the *visible* map, not under the rail. */}
      <div className="fixed inset-x-0 top-4 z-30 px-4 md:pr-[calc(15rem+1.5rem)]">
        <div className="mx-auto flex h-12 w-full max-w-xl items-center gap-3 rounded-full border border-line bg-surface/90 px-4 shadow-elev-2 backdrop-blur">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Search className="h-5 w-5 shrink-0 text-content-muted" />
            <span className="min-w-0 flex-1 truncate text-right text-body text-content">
              {activeSearchQuery || "جای خوبی نزدیکته؟"}
            </span>
          </button>
          {activeSearchQuery && (
            <Button isIconOnly radius="full" size="sm" variant="light" onPress={clearSearch}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* ---- Category picker (animated drawer button) ---- */}
      {/* md+: shift clear of the side rail so it isn't hidden behind it. */}
      <MapCategoryPicker
        value={selectedType}
        onChange={setCategory}
        className="fixed right-4 top-[84px] z-30 md:right-[calc(15rem+1rem)]"
      />

      {/* ---- Floating controls (top-left) ---- */}
      <div className="fixed left-4 top-[84px] z-20 flex flex-col gap-3">
        <button type="button" onClick={openFilterSheet} className={controlBtn} aria-label="فیلتر">
          <SlidersHorizontal className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setIsNearbyOpen(true)} className={controlBtn} aria-label="فعالیت‌های نزدیک">
          <ListFilter className="h-5 w-5" />
        </button>
        <button type="button" onClick={recenter} className={controlBtn} aria-label="موقعیت من">
          <LocateFixed className="h-5 w-5" />
        </button>
      </div>

      {/* ---- Nearby events sheet ---- */}
      <BottomSheet isOpen={isNearbyOpen} onClose={() => setIsNearbyOpen(false)}>
        <div className="px-4">
          <header className="mb-2 text-center">
            <h1 className="font-display text-title font-bold text-content">
              فعالیت‌های نزدیک تو
            </h1>
          </header>
          <NearbyActivitiesDynamic
            lat={userLocation?.lat ?? currentCenter.lat}
            long={userLocation?.lng ?? currentCenter.lng}
            dist={5000}
            selectedActivities={selectedActivities}
            selectedType={selectedType}
            excludePast={excludePast}
            memberFilter={memberFilter}
            activeDateFilter={activeDateFilter}
            limit={20}
          />
        </div>
      </BottomSheet>

      {/* ---- Filter sheet (tabs + chip grid) ---- */}
      <RehashBottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        contentClassName="!p-0 !overflow-hidden"
      >
        <div className="flex h-[75vh] flex-col text-right" dir="rtl">
          <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-heading text-content">فیلتر رویدادها</h2>
              <Button size="sm" variant="light" className="text-label" onPress={clearFilters}>
                حذف فیلترها
              </Button>
            </div>

            {/* activity type — tabs + chip grid */}
            <section className="space-y-3">
              <h3 className="text-label font-semibold text-content">نوع فعالیت</h3>
              <CategoryTabs value={filterTab} onChange={setFilterTab} />

              <div className="flex flex-wrap gap-2">
                {!activitiesByCategory ? (
                  <span className="text-caption text-content-muted">
                    فهرست فعالیت‌ها بارگذاری نشد — برای مشاهده وارد حساب شوید یا اتصال را بررسی کنید.
                  </span>
                ) : tabActivities.length === 0 ? (
                  <span className="text-caption text-content-muted">موردی در این دسته نیست.</span>
                ) : (
                  tabActivities.map((opt) => (
                    <FilterChip
                      key={opt.id}
                      label={opt.label}
                      selected={draftActivities.includes(opt.id)}
                      onToggle={() => toggleDraftActivity(opt.id)}
                    />
                  ))
                )}
              </div>
            </section>

            <Divider className="bg-line" />

            {/* membership */}
            <section className="space-y-2">
              <h3 className="text-label font-semibold text-content">عضویت</h3>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { v: "ALL", l: "همه" },
                    { v: "MEMBER", l: "عضو هستم" },
                    { v: "NOT_MEMBER", l: "عضو نیستم" },
                  ] as { v: MemberFilter; l: string }[]
                ).map((m) => (
                  <FilterChip
                    key={m.v}
                    label={m.l}
                    selected={draftMemberFilter === m.v}
                    onToggle={() => {
                      if (m.v === "NOT_MEMBER" && draftIsHostOnly) return;
                      setDraftMemberFilter(m.v);
                    }}
                  />
                ))}
              </div>
            </section>

            <Divider className="bg-line" />

            {/* toggles */}
            <section className="space-y-2">
              <FilterToggleRow
                label="فقط میزبان‌ها"
                desc="فقط رویدادهایی که میزبانشان هستم"
                on={draftIsHostOnly}
                onToggle={() => {
                  setDraftIsHostOnly((p) => !p);
                  if (!draftIsHostOnly && draftMemberFilter === "NOT_MEMBER")
                    setDraftMemberFilter("MEMBER");
                }}
              />
              <FilterToggleRow
                label="پنهان کردن گذشته"
                desc="رویدادهای شروع‌شده را نشان نده"
                on={draftExcludePast}
                onToggle={() => setDraftExcludePast((p) => !p)}
              />
            </section>

            <Divider className="bg-line" />

            {/* date range */}
            <section className="space-y-2">
              <h3 className="text-label font-semibold text-content">بازه زمانی</h3>
              <div className="flex justify-center">
                <I18nProvider locale="fa-IR-u-ca-persian">
                  <RangeCalendar
                    color="primary"
                    aria-label="بازه تاریخی"
                    value={draftDateRange}
                    onChange={setDraftDateRange}
                  />
                </I18nProvider>
              </div>
              {draftDateRange && (
                <Button
                  size="sm"
                  variant="light"
                  className="text-label"
                  onPress={() => setDraftDateRange(null)}
                >
                  حذف بازه زمانی
                </Button>
              )}
            </section>
          </div>

          <div className="shrink-0 border-t border-line bg-elevated px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            <div className="flex gap-3">
              <Button fullWidth variant="flat" onPress={() => setIsFilterSheetOpen(false)}>
                بستن
              </Button>
              <Button color="primary" fullWidth onPress={applyFilters}>
                اعمال فیلتر
              </Button>
            </div>
          </div>
        </div>
      </RehashBottomSheet>

      {/* ---- Search overlay ---- */}
      <div
        className={`fixed inset-0 z-[70] bg-canvas transition-opacity duration-200 ${
          isSearchOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        dir="rtl"
      >
        <div className="px-4 pt-4">
          <div className="flex items-center gap-2">
            <Button isIconOnly radius="full" variant="flat" onPress={() => setIsSearchOpen(false)} aria-label="بستن">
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

      {/* ---- Event detail modal ---- */}
      {activeEventId && (
        <EventWrapper eventId={activeEventId} onClose={() => setActiveEventId(null)} />
      )}
    </div>
  );
}
