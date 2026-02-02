// app/components/MapClient.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Map as MapView, Marker } from "@vis.gl/react-maplibre";
import type { MouseEvent as ReactMouseEvent } from "react";
import maplibregl from "maplibre-gl";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import EventWrapper from "../ui/cards/EventCardWrapper";
import RehashBottomSheet from "@/components/ui/drawer/RehashBottomSheet";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityCategory, MemberFilter, Event } from "@/types/event";
export type { ActivityCategory, MemberFilter, Event };
import {
  Button,
  Chip,
  RangeCalendar,
  Divider,
  Spacer,
  Input,
  Tabs,
  Tab,
  Listbox,
  ListboxItem,
} from "@heroui/react";
import { Menu, Plus, SlidersHorizontal, Search, X } from "lucide-react";
import { CalendarDate } from "@internationalized/date";
import { I18nProvider } from "@react-aria/i18n";
import React from "react";
import BottomSheet from "../ui/drawer/RehashBottomSheetScrollable";
import AppSidebar, { SidebarItem } from "../ui/drawer/SideBar";
import { useRouter } from "next/navigation";
import NearbyActivitiesDynamic from "../NearbyActivitiesDynamic";
import RehashButton from "../ui/buttons/RehashButton";

const INITIAL_VIEW_STATE = {
  longitude: 51.4078,
  latitude: 35.7195,
  zoom: 12.2,
};

type BackendActivityItem = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type ActivitiesApiResponse = {
  message: string;
  data: Record<ActivityCategory, BackendActivityItem[]>;
};

// 🔹 داینامیک کردن dist بر اساس zoom
const getDistForZoom = (zoom: number): number => {
  if (zoom >= 16) return 0.09;
  if (zoom >= 14) return 0.12;
  if (zoom >= 12) return 0.15;
  if (zoom >= 10) return 0.4;
  return 5;
};

type DateFilter = {
  from?: string;
  to?: string;
} | null;

// ---------- Search Types ----------
type GeocodeResult = {
  id: string; // place_id
  name: string;
  lat: number;
  lng: number;
  bbox?: [number, number, number, number];
  raw?: any;
  distanceKm?: number; // calculated client-side
};

type SearchTabKey = "events" | "places";
function getPlaceFullAddress(p: GeocodeResult) {
  // اولویت با آدرسی که موقع سرچ ذخیره کردیم
  const full = p?.raw?.fullFaAddress;
  if (typeof full === "string" && full.trim()) return full;

  // اگر fullFaAddress نبود، از display_name خام nominatim استفاده کن
  const dn = p?.raw?.display_name;
  if (typeof dn === "string" && dn.trim()) return dn;

  // در نهایت، یک آدرس کوتاه از structure بساز (اگر داشت)
  return buildAddressLine(p?.raw) || null;
}

function getPersianFullAddress(details: any, fallback?: string | null) {
  // 1) اگر details خودش display_name/localname فارسی داشت
  const dn = details?.display_name;
  if (
    typeof dn === "string" &&
    /[اآبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی]/.test(dn)
  ) {
    return dn;
  }

  const ln = details?.localname;
  if (typeof ln === "string" && ln.trim()) {
    // localname معمولاً فقط اسم است، اما اگر full address بود، استفاده می‌کنیم
    // اگر فقط اسم بود، باز هم بد نیست؛ ولی ترجیح با display_name است
  }

  // 2) اگر address array دارد (localname های فارسی)
  const addrArr = Array.isArray(details?.address) ? details.address : [];
  const persianParts = addrArr
    .map((x: any) => x?.localname)
    .filter((x: any) => typeof x === "string" && x.trim());

  if (persianParts.length > 0) {
    // از جزئی به کلی: معمولاً ترتیبش خوب است، ولی برای آدرس کامل، همه را با "،" می‌چینیم
    // اگر خیلی طولانی شد، بعداً می‌توانیم truncate کنیم
    return persianParts.join("، ");
  }

  // 3) fallback از سرچ (همان چیزی که قبلاً نشان می‌داد)
  if (fallback && typeof fallback === "string") return fallback;

  return null;
}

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

// Haversine distance in KM
function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;

  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  return R * c;
}

function formatDistance(km?: number) {
  if (km === undefined || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} متر`;
  if (km < 10) return `${km.toFixed(1)} کیلومتر`;
  return `${Math.round(km)} کیلومتر`;
}

function pickLocalName(details: any, fallback?: string) {
  return (
    details?.localname ||
    details?.names?.name ||
    details?.name ||
    details?.display_name ||
    fallback ||
    "بدون نام"
  );
}

function buildAddressLine(details: any) {
  // Nominatim details sometimes has "address" array; sometimes addresstags.
  // We create a short line: city/province/country if present.
  const parts: string[] = [];

  // address array
  const addrArr = Array.isArray(details?.address) ? details.address : [];
  const addrNames = addrArr
    .map((x: any) => x?.localname)
    .filter(Boolean)
    .slice(0, 6);

  // if address array has meaningful levels, pick a few from the end too
  // e.g., Tehran, Tehran Province, Iran
  if (addrNames.length > 0) {
    // Remove duplicates while keeping order
    const uniq: string[] = [];
    for (const n of addrNames) if (!uniq.includes(n)) uniq.push(n);
    // Prefer broader location context (last ones)
    const tail = uniq.slice(Math.max(0, uniq.length - 4));
    parts.push(...tail);
  } else if (details?.addresstags && typeof details.addresstags === "object") {
    const a = details.addresstags;
    const candidates = [
      a.city,
      a.town,
      a.village,
      a.county,
      a.state,
      a.country,
    ].filter(Boolean);
    const uniq: string[] = [];
    for (const n of candidates) if (!uniq.includes(n)) uniq.push(n);
    parts.push(...uniq.slice(0, 4));
  }

  const line = parts.filter(Boolean).join("، ");
  return line || null;
}

export default function MapClient() {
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

  const mapRef = useRef<maplibregl.Map | null>(null);

  const [events, setEvents] = useState<Event[]>([]);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  // ✅ Activities از بک‌اند
  const [activitiesByCategory, setActivitiesByCategory] = useState<Record<
    ActivityCategory,
    BackendActivityItem[]
  > | null>(null);

  // آخرین مرکز مپ
  const [currentCenter, setCurrentCenter] = useState({
    lat: INITIAL_VIEW_STATE.latitude,
    lng: INITIAL_VIEW_STATE.longitude,
    zoom: INITIAL_VIEW_STATE.zoom,
  });

  // لوکیشن کاربر (برای مرتب‌سازی نتایج نزدیک)
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        // ignore (fallback to currentCenter)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30_000 }
    );
  }, []);

  // ------------------ فیلترهای اعمال‌شده (applied) ------------------
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityCategory | "">("");
  const [excludePast, setExcludePast] = useState<boolean>(true);

  // ✅ سه‌حالته
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("ALL");

  // ✅ isHost (طبق داک) - فقط رویدادهایی که کاربر میزبان است
  const [isHostOnly, setIsHostOnly] = useState<boolean>(false);

  const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>(null);

  // ------------------ فیلترهای در حال ویرایش در BottomSheet (draft) ------------------
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [draftActivities, setDraftActivities] = useState<string[]>([]);
  const [draftType, setDraftType] = useState<ActivityCategory | "">("");
  const [draftExcludePast, setDraftExcludePast] = useState<boolean>(true);

  // ✅ سه‌حالته
  const [draftMemberFilter, setDraftMemberFilter] =
    useState<MemberFilter>("ALL");

  // ✅ isHost draft
  const [draftIsHostOnly, setDraftIsHostOnly] = useState<boolean>(false);

  const [draftDateRange, setDraftDateRange] = useState<any | null>(null);

  // ✅ Sync منطقی: اگر isHost=true باشد، "عضو نیستم" نباید قابل انتخاب باشد
  useEffect(() => {
    if (draftIsHostOnly && draftMemberFilter === "NOT_MEMBER") {
      setDraftMemberFilter("MEMBER");
    }
  }, [draftIsHostOnly, draftMemberFilter]);

  // فقط برای debug
  const accessToken = useAuthStore((s) => s.accessToken);
  useEffect(() => {
    console.log("accessToken", accessToken);
  }, [accessToken]);

  const items: SidebarItem[] = [
    {
      label: "پروفایل کاربری",
      description: "مشاهده و ویرایش اطلاعات",
      icon: <span className="text-lg">👤</span>,
      onClick: () => {
        router.push("/profile");
        console.log("گرفتیم رفتیم پروفایل");
      },
    },
    {
      label: "فعالیت‌ها",
      description: "لیست فعالیت‌های من",
      icon: <span className="text-lg">📋</span>,
      onClick: () => {
        router.push("/SideBar/MyActivities");
        console.log("رفتیم صفحه فعالیت‌ها");
      },
    },
    {
      label: "تنظیمات",
      icon: <span className="text-lg">⚙️</span>,
      onClick: () => {
        console.log("صفحه تنظیمات");
      },
    },
    {
      label: "خروج از حساب",
      tone: "danger",
      icon: <span className="text-lg">🚪</span>,
      onClick: () => {
        console.log("خروج کاربر");
      },
    },
  ];

  // ✅ fetch activities فقط یک‌بار
  useEffect(() => {
    if (!accessToken) return; // ✅ تا توکن نیومده، هیچ ریکوئستی نزن

    const fetchActivities = async () => {
      try {
        const res = await apiFetch(`/activities`);
        if (!res.ok) {
          const t = await res.text();
          console.error("Activities fetch failed:", res.status, t);
          return;
        }
        const json: ActivitiesApiResponse = await res.json();
        setActivitiesByCategory(json.data);
      } catch (err) {
        console.error("Error calling /activities:", err);
      }
    };

    fetchActivities();
  }, [accessToken]);

  // ✅ map داینامیک activityId -> category
  const activityIdToCategory = useMemo(() => {
    const map = new Map<string, ActivityCategory>();
    if (!activitiesByCategory) return map;

    (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) => {
      activitiesByCategory[cat]?.forEach((a) => {
        map.set(a.id, cat);
      });
    });

    return map;
  }, [activitiesByCategory]);

  const getCategoryForActivityId = (
    id?: string
  ): ActivityCategory | undefined => {
    if (!id) return undefined;
    return activityIdToCategory.get(id);
  };

  // ✅ ساخت groupedActivities از بک‌اند (بدون map دستی)
  const groupedActivities = useMemo(() => {
    const groups: Record<ActivityCategory, { id: string; label: string }[]> = {
      SPORTS: [],
      FUN: [],
      INTELLECTUAL: [],
    };

    if (!activitiesByCategory) return groups;

    (Object.keys(activitiesByCategory) as ActivityCategory[]).forEach((cat) => {
      const list = activitiesByCategory[cat] ?? [];
      list.forEach((a) => groups[cat].push({ id: a.id, label: a.name }));
    });

    return groups;
  }, [activitiesByCategory]);

  // 🛰️ تابع fetch از backend
  const fetchEvents = async (lat: number, lng: number, dist: number) => {
    try {
      setIsLoadingEvents(true);
      setEventsError(null);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const body: any = {
        location: {
          lat,
          long: lng,
          dist,
        },
        filter: {},
        pagination: {
          cursor: 0,
          limit: 100,
        },
        fields: [
          "id",
          "name",
          "description",
          "activity",
          "location",
          "startTime",
          "isMember",
          "isHost",
        ],
      };

      body.filter.excludePast = excludePast;

      if (selectedActivities.length > 0) {
        body.filter.activity = selectedActivities;
      }

      if (selectedType) {
        body.filter.type = selectedType;
      }

      if (isHostOnly) {
        body.filter.is_host = true;
        body.filter.is_member = true;
      } else {
        if (memberFilter !== "ALL") {
          body.filter.is_member = memberFilter === "MEMBER";
        }
      }

      if (activeDateFilter?.from) {
        body.filter.dateFrom = activeDateFilter.from;
      }
      if (activeDateFilter?.to) {
        body.filter.dateTo = activeDateFilter.to;
      }

      const response = await apiFetch(`/events/search`, {
        method: "POST",
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("Events search failed:", response.status, text);
        setEventsError("خطا در دریافت ایونت‌ها");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let data: any[] = await response.json();

      if (activeDateFilter?.from || activeDateFilter?.to) {
        const fromTime = activeDateFilter.from
          ? new Date(activeDateFilter.from).getTime()
          : undefined;
        const toTime = activeDateFilter.to
          ? new Date(activeDateFilter.to).getTime()
          : undefined;

        data = data.filter((e) => {
          if (!e.startTime) return false;
          const t = new Date(e.startTime).getTime();
          if (fromTime !== undefined && t < fromTime) return false;
          if (toTime !== undefined && t > toTime) return false;
          return true;
        });
      }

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
          location: {
            lat: e.location.lat,
            long: e.location.long,
            distance: e.location.distance,
          },
          startTime: e.startTime,
          participantCount: Number.isFinite(e.participantCount)
            ? e.participantCount
            : 0,
          maxParticipants: Number.isFinite(e.maxParticipants)
            ? e.maxParticipants
            : 0,
          isMember: !!e.isMember,
          isHost: !!(e.isHost ?? e.is_host),
          category: getCategoryForActivityId(e.activity),
          icon: e.icon ?? undefined,
        }));

      setEvents(mapped);
    } catch (err) {
      console.error("Error calling /events/search:", err);
      setEventsError("مشکلی در ارتباط با سرور پیش آمد");
    } finally {
      setIsLoadingEvents(false);
    }
  };
  useEffect(() => {
    if (!accessToken) return; // ✅

    const dist = getDistForZoom(currentCenter.zoom);
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    accessToken, // ✅ اضافه شد
    currentCenter,
    selectedActivities,
    selectedType,
    excludePast,
    memberFilter,
    isHostOnly,
    activeDateFilter,
  ]);

  // 🟢 هر وقت مرکز مپ یا فیلترهای اعمال‌شده عوض شدند → fetch جدید
  useEffect(() => {
    const dist = getDistForZoom(currentCenter.zoom);
    fetchEvents(currentCenter.lat, currentCenter.lng, dist);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentCenter,
    selectedActivities,
    selectedType,
    excludePast,
    memberFilter,
    isHostOnly,
    activeDateFilter,
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMapMoveEnd = (event: any) => {
    const { longitude, latitude, zoom } = event.viewState;
    setCurrentCenter({ lat: latitude, lng: longitude, zoom });
  };

  const handleMarkerClick = (
    e: ReactMouseEvent<HTMLDivElement>,
    event: Event
  ) => {
    e.stopPropagation();
    setActiveEventId(event.id);
  };

  const openFilterSheet = () => {
    setDraftActivities(selectedActivities);
    setDraftType(selectedType);
    setDraftExcludePast(excludePast);
    setDraftMemberFilter(memberFilter);
    setDraftIsHostOnly(isHostOnly);

    if (activeDateFilter?.from || activeDateFilter?.to) {
      const from = activeDateFilter.from
        ? new Date(activeDateFilter.from)
        : null;
      const to = activeDateFilter.to ? new Date(activeDateFilter.to) : null;

      const start = from
        ? new CalendarDate(
            from.getFullYear(),
            from.getMonth() + 1,
            from.getDate()
          )
        : null;
      const end = to
        ? new CalendarDate(to.getFullYear(), to.getMonth() + 1, to.getDate())
        : null;

      if (start && end) {
        setDraftDateRange({ start, end });
      } else if (start && !end) {
        setDraftDateRange({ start, end: start });
      } else {
        setDraftDateRange(null);
      }
    } else {
      setDraftDateRange(null);
    }

    setIsFilterSheetOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedActivities(draftActivities);
    setSelectedType(draftType);
    setExcludePast(draftExcludePast);
    setIsHostOnly(draftIsHostOnly);

    if (draftIsHostOnly && draftMemberFilter === "NOT_MEMBER") {
      setMemberFilter("MEMBER");
    } else {
      setMemberFilter(draftMemberFilter);
    }

    if (draftDateRange?.start && draftDateRange?.end) {
      const fromDate = new Date(
        draftDateRange.start.year,
        draftDateRange.start.month - 1,
        draftDateRange.start.day,
        0,
        0,
        0,
        0
      );

      const toDate = new Date(
        draftDateRange.end.year,
        draftDateRange.end.month - 1,
        draftDateRange.end.day,
        23,
        59,
        59,
        999
      );

      setActiveDateFilter({
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
      });
    } else {
      setActiveDateFilter(null);
    }

    setIsFilterSheetOpen(false);
  };

  const handleClearFilters = () => {
    setDraftActivities([]);
    setDraftType("");
    setDraftExcludePast(true);
    setDraftMemberFilter("ALL");
    setDraftIsHostOnly(false);
    setDraftDateRange(null);
  };

  const toggleDraftActivity = (id: string) => {
    setDraftActivities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const MemberFilterBox = ({
    value,
    label,
    disabled,
  }: {
    value: MemberFilter;
    label: string;
    disabled?: boolean;
  }) => {
    const selected = draftMemberFilter === value;

    return (
      <button
        type="button"
        disabled={!!disabled}
        onClick={() => {
          if (disabled) return;
          setDraftMemberFilter(value);
        }}
        className={[
          "w-full text-right px-3 py-3 rounded-xl border transition",
          "text-sm",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          selected
            ? "bg-success-500 border-success-600 text-white"
            : "bg-white border-gray-300 text-gray-800",
        ].join(" ")}
      >
        {label}
      </button>
    );
  };

  // -------------------------------
  // Search Overlay
  // -------------------------------
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTab, setSearchTab] = useState<SearchTabKey>("events");
  const [searchQuery, setSearchQuery] = useState("");

  // 🔹 این state برای نمایش query روی SearchBar اصلی (حتی وقتی overlay بسته است)
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>("");

  const debouncedQuery = useDebouncedValue(searchQuery, 350);

  // --- Event Search Results
  const eventSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return events
      .filter((e) => {
        const n = (e.name || "").toLowerCase();
        const d = (e.description || "").toLowerCase();
        return n.includes(q) || d.includes(q);
      })
      .slice(0, 30);
  }, [searchQuery, events]);

  // --- Place Search Results
  const [placeResults, setPlaceResults] = useState<GeocodeResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const placesAbortRef = useRef<AbortController | null>(null);

  // --- Selected Place BottomSheet
  const [isPlaceSheetOpen, setIsPlaceSheetOpen] = useState(false);
  const [activePlace, setActivePlace] = useState<GeocodeResult | null>(null);
  const [activePlaceDetails, setActivePlaceDetails] = useState<any | null>(
    null
  );
  const [isLoadingPlaceDetails, setIsLoadingPlaceDetails] = useState(false);

  const clearSearchEverywhere = () => {
    setSearchQuery("");
    setActiveSearchQuery("");
    setPlaceResults([]);
    setPlacesError(null);
    setIsSearchingPlaces(false);

    // close place sheet if open
    setIsPlaceSheetOpen(false);
    setActivePlace(null);
    setActivePlaceDetails(null);

    // abort pending request
    if (placesAbortRef.current) placesAbortRef.current.abort();
  };

  const closeSearchOverlay = () => {
    setIsSearchOpen(false);
  };

  const flyTo = (lng: number, lat: number, zoom = 15) => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: [lng, lat],
      zoom,
      speed: 1.2,
      curve: 1.42,
      essential: true,
    });
  };

  const onSelectPlace = async (place: GeocodeResult) => {
    const shortName =
      (place.raw?.name_fa as string) ||
      (place.raw?.localname as string) ||
      (place.raw?.name as string) ||
      place.name; // fallback

    setActivePlace({
      ...place,
      name: place.raw?.name || shortName, // ✅ از اول title فقط اسم
    });
    setIsPlaceSheetOpen(true);
    setActivePlaceDetails(null);
    setIsLoadingPlaceDetails(true);

    try {
      const res = await fetch(
        `/api/geocode/details?place_id=${encodeURIComponent(place.id)}`
      );
      if (!res.ok) {
        setActivePlaceDetails({ error: "خطا در دریافت جزئیات مکان" });
        return;
      }
      const json = await res.json();
      setActivePlaceDetails(json?.data ?? json);
    } catch (e) {
      setActivePlaceDetails({ error: "مشکلی در ارتباط با سرور پیش آمد" });
    } finally {
      setIsLoadingPlaceDetails(false);
    }
  };

  const onSelectEvent = (ev: Event) => {
    flyTo(ev.location.long, ev.location.lat, Math.max(currentCenter.zoom, 15));
    setActiveEventId(ev.id);
    closeSearchOverlay();
  };

  // --- live search places + sort by proximity
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (searchTab !== "places") return;

    if (q.length < 2) {
      setPlaceResults([]);
      setPlacesError(null);
      setIsSearchingPlaces(false);
      setActiveSearchQuery("");
      return;
    }

    // وقتی کاربر تایپ می‌کند، همان لحظه activeSearchQuery را هم set می‌کنیم
    setActiveSearchQuery(q);

    if (placesAbortRef.current) {
      placesAbortRef.current.abort();
    }
    const ac = new AbortController();
    placesAbortRef.current = ac;

    const run = async () => {
      try {
        setIsSearchingPlaces(true);
        setPlacesError(null);

        const url = `/api/geocode?q=${encodeURIComponent(
          q
        )}&countrycodes=ir&limit=15`;
        const res = await fetch(url, { signal: ac.signal });

        if (!res.ok) {
          setPlacesError("خطا در دریافت نتایج مکان");
          setPlaceResults([]);
          return;
        }

        const json = await res.json();
        const data: GeocodeResult[] = Array.isArray(json?.data)
          ? json.data
          : [];

        const ref = userLocation ?? {
          lat: currentCenter.lat,
          lng: currentCenter.lng,
        };

        const withDist = data.map((x) => {
          // ✅ این همان چیزی است که قبلاً به عنوان title می‌دیدی (قبل از load شدن details)
          // یعنی رشته‌ی کاملِ نمایش داده شده از سرچ
          const fullFaAddress =
            (x.raw?.display_name_fa as string) ||
            (x.raw?.display_name as string) ||
            x.name; // اگر API شما همین x.name را full address می‌دهد

          // ✅ اسم کوتاه برای label/title
          const shortName =
            (x.raw?.name_fa as string) ||
            (x.raw?.localname as string) ||
            (x.raw?.name as string) ||
            // اگر name کوتاه نبود، حداقل از fullFaAddress یک تکه کوتاه بردار
            String(fullFaAddress).split("،")[0]?.trim() ||
            x.name;

          return {
            ...x,
            name: shortName, // فقط اسم کوتاه
            raw: { ...(x.raw ?? {}), fullFaAddress }, // ✅ آدرس کامل سرچ را ذخیره کن
            distanceKm: distanceKm(ref, { lat: x.lat, lng: x.lng }),
          };
        });

        // ✅ Sort by distance first (closest first)
        withDist.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

        setPlaceResults(withDist);
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        setPlacesError("مشکلی در ارتباط با سرور پیش آمد");
        setPlaceResults([]);
      } finally {
        setIsSearchingPlaces(false);
      }
    };

    run();
  }, [
    debouncedQuery,
    searchTab,
    userLocation,
    currentCenter.lat,
    currentCenter.lng,
  ]);

  // Enter behavior
  const handleSearchEnter = () => {
    if (searchTab === "places") {
      const first = placeResults[0];
      if (!first) return;
      flyTo(first.lng, first.lat, 15);
      closeSearchOverlay();
      return;
    }

    const firstEv = eventSearchResults[0];
    if (!firstEv) return;
    onSelectEvent(firstEv);
  };

  // -------------------------------
  // Render
  // -------------------------------
  return (
    <div className="relative w-full h-full">
      <MapView
        mapLib={maplibregl}
        initialViewState={INITIAL_VIEW_STATE}
        mapStyle="/map-styles/persianv1.json"
        style={{ width: "100%", height: "100%", direction: "ltr" }}
        onMoveEnd={handleMapMoveEnd}
        onLoad={(e) => {
          mapRef.current = e?.target ?? null;
        }}
      >
        {/* --- Event Markers --- */}
        {events.map((ev) => (
          <Marker
            key={ev.id}
            longitude={ev.location?.long ?? 0}
            latitude={ev.location?.lat ?? 0}
            anchor="bottom"
          >
            <div
              onClick={(e) => handleMarkerClick(e, ev)}
              className="flex flex-col items-center gap-1 cursor-pointer"
            >
              <div className="relative flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 bg-white shadow-md">
                {ev.activity && (
                  <ActivityIcon
                    type={ev.activity.id as any}
                    className="w-5 h-5 text-sky-600"
                  />
                )}
              </div>

              <div className="w-0 h-0 -mt-1 border-l-[6px] border-r-[6px] border-l-transparent border-r-transparent border-t-8 border-t-white drop-shadow-md" />
            </div>
          </Marker>
        ))}

        {/* --- Place Search Red Markers + label --- */}
        {placeResults.map((p) => (
          <Marker
            key={`place-${p.id}`}
            longitude={p.lng}
            latitude={p.lat}
            anchor="bottom"
          >
            <div
              className="cursor-pointer flex flex-col items-center gap-1"
              onClick={(e) => {
                e.stopPropagation();
                void onSelectPlace(p);
              }}
              title={p.name}
            >
              {/* label */}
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
                  direction-rtl
                  text-right
                "
                style={{ direction: "rtl", unicodeBidi: "plaintext" }}
              >
                {p.name}
              </div>

              <RedPin />
            </div>
          </Marker>
        ))}
      </MapView>

      {/* دکمه آیکون فیلتر روی مپ */}
      <div className="absolute bottom-4 left-4 z-30">
        <Button
          isIconOnly
          radius="full"
          variant="solid"
          color="success"
          onPress={openFilterSheet}
          className="shadow-lg"
        >
          <SlidersHorizontal className="w-5 h-5 text-white" />
        </Button>
      </div>

      <div className="fixed bottom-6 right-4 z-50">
        <Button
          isIconOnly
          radius="full"
          size="lg"
          variant="solid"
          color="success"
          onPress={() => {
            router.push("/AddEvent");
          }}
          className="shadow-xl"
          aria-label="افزودن"
        >
          <Plus className="text-white" />
        </Button>
      </div>

      <div className="absolute top-5 right-4 z-50">
        <Button
          isIconOnly
          radius="full"
          variant="solid"
          color="success"
          onPress={() => setSidebarOpen(true)}
          className="shadow-lg size-10"
          aria-label="منو"
        >
          <Menu className="w-6 h-6 text-white" />
        </Button>
      </div>

      <AppSidebar
        isOpen={sidebarOpen}
        onOpenChange={setSidebarOpen}
        title="منوی کاربری"
        items={items}
        closeLabel="بستن"
      />

      <div className="absolute bottom-16 left-4 z-30">
        <Button
          isIconOnly
          radius="full"
          variant="solid"
          color="success"
          onPress={() => setIsOpen(true)}
          className="shadow-lg"
        >
          <svg
            fill="#fff"
            height="24px"
            width="24px"
            version="1.1"
            id="Capa_1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 209.281 209.281"
          >
            <g>
              <path d="M104.641,0.001C46.941,0.001,0,46.942,0,104.642C0,162.34,46.941,209.28,104.641,209.28s104.641-46.94,104.641-104.639C209.281,46.942,162.34,0.001,104.641,0.001z M104.641,194.28C55.212,194.28,15,154.068,15,104.642c0-49.428,40.212-89.641,89.641-89.641c49.428,0,89.641,40.213,89.641,89.641C194.281,154.068,154.068,194.28,104.641,194.28z" />
              <path d="M104.639,46.612c-25.133,0-45.58,20.45-45.58,45.588c0,41.655,39.783,68.14,41.476,69.246c1.247,0.815,2.675,1.223,4.104,1.223c1.429,0,2.857-0.407,4.104-1.222c1.693-1.107,41.48-27.592,41.48-69.247C150.223,67.062,129.773,46.612,104.639,46.612z M104.626,145.84c-9.189-7.29-30.568-27.104-30.568-53.64c0-16.866,13.718-30.588,30.58-30.588c16.864,0,30.584,13.722,30.584,30.588C135.223,118.615,113.812,138.519,104.626,145.84z" />
            </g>
          </svg>
        </Button>
      </div>

      <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <div className="px-4">
          <header className="text-center mb-2">
            <h1 className="text-2xl font-bold text-[#071D1D]">
              فعالیت‌های نزدیک من
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              این‌ها نمونه فعالیت‌هایی هستن که می‌تونی نزدیک خودت پیدا کنی.
            </p>
          </header>

          <Spacer y={2} />
          <NearbyActivitiesDynamic
            lat={35.72}
            long={51.4}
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

      {/* BottomSheet فیلترها */}
      <RehashBottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
      >
        <div className="rtl text-right flex flex-col h-[80vh]">
          <div className="flex-1 overflow-y-auto px-4 pt-4 pb-20">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold">فیلتر رویدادها</h2>
              <Button
                size="sm"
                variant="light"
                className="text-xs"
                onPress={handleClearFilters}
              >
                حذف همه فیلترها
              </Button>
            </div>

            <Divider className="my-3" />

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">بازه زمانی</h3>
              <p className="text-[11px] text-gray-500">
                بازه تاریخی مورد نظر برای زمان شروع رویدادها را انتخاب کن.
              </p>
              <div className="flex justify-center">
                <I18nProvider locale="fa-IR-u-ca-persian">
                  <RangeCalendar
                    color="success"
                    aria-label="بازه تاریخی رویدادها"
                    value={draftDateRange}
                    onChange={setDraftDateRange}
                  />
                </I18nProvider>
              </div>
              <RehashButton
                className="shadow-sm"
                customColor="white"
                onPress={() => setDraftDateRange(null)}
                text="حذف بازه زمانی"
              />
            </section>

            <Divider className="my-3" />

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">عضویت در رویداد</h3>
              <p className="text-[11px] text-gray-500">
                اگر روی «همه فعالیت‌ها» باشد، هیچ فیلدی به API ارسال نمی‌شود.
              </p>

              <div className="p-3 rounded-xl border border-gray-300 space-y-2">
                <MemberFilterBox value="ALL" label="همه فعالیت‌ها" />
                <MemberFilterBox value="MEMBER" label="عضو هستم" />
                <MemberFilterBox
                  value="NOT_MEMBER"
                  label="عضو نیستم"
                  disabled={draftIsHostOnly}
                />
              </div>
            </section>

            <Divider className="my-3" />

            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold">فقط میزبان‌ها</span>
                  <span className="text-[11px] text-gray-500">
                    فقط رویدادهایی را نشان بده که من میزبان‌شان هستم.
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={draftIsHostOnly ? "solid" : "flat"}
                  color={draftIsHostOnly ? "success" : "default"}
                  onPress={() => {
                    setDraftIsHostOnly((p) => !p);
                    if (
                      !draftIsHostOnly &&
                      draftMemberFilter === "NOT_MEMBER"
                    ) {
                      setDraftMemberFilter("MEMBER");
                    }
                  }}
                >
                  {draftIsHostOnly ? "فعال" : "غیرفعال"}
                </Button>
              </div>
            </section>

            <Divider className="my-3" />

            <section className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col text-right">
                  <span className="text-sm font-semibold">
                    پنهان کردن گذشته
                  </span>
                  <span className="text-[11px] text-gray-500">
                    رویدادهایی که زمان شروع‌شان گذشته را نمایش نده.
                  </span>
                </div>

                <Button
                  size="sm"
                  variant={draftExcludePast ? "solid" : "flat"}
                  color={draftExcludePast ? "success" : "default"}
                  onPress={() => setDraftExcludePast((p) => !p)}
                >
                  {draftExcludePast ? "فعال" : "غیرفعال"}
                </Button>
              </div>
            </section>

            <Divider className="my-3" />

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">نوع فعالیت‌ها</h3>

              {groupedActivities.SPORTS.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-gray-600">ورزشی</h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.SPORTS.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "success" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}

              {groupedActivities.FUN.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-gray-600">
                    تفریحی
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.FUN.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "warning" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}

              {groupedActivities.INTELLECTUAL.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-gray-600">
                    فکری / آموزشی
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groupedActivities.INTELLECTUAL.map((opt) => {
                      const selected = draftActivities.includes(opt.id);
                      return (
                        <Chip
                          key={opt.id}
                          variant={selected ? "solid" : "faded"}
                          color={selected ? "primary" : "default"}
                          size="md"
                          className="cursor-pointer"
                          onClick={() => toggleDraftActivity(opt.id)}
                        >
                          {opt.label}
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          <div className="fixed right-0 left-0 bottom-0 bg-white border-t border-gray-200 p-4">
            <div className="flex gap-3">
              <Button
                fullWidth
                variant="flat"
                onPress={() => setIsFilterSheetOpen(false)}
              >
                بستن
              </Button>
              <Button color="success" fullWidth onPress={handleApplyFilters}>
                اعمال فیلتر
              </Button>
            </div>
          </div>
        </div>
      </RehashBottomSheet>

      {/* مودال نمایش جزئیات Event */}
      {activeEventId && (
        <EventWrapper
          eventId={activeEventId}
          onClose={() => setActiveEventId(null)}
        />
      )}

      {/* ------------------------------ */}
      {/* Top Search Bar (shows activeSearchQuery + clear X) */}
      {/* ------------------------------ */}
      <div className="fixed left-0 right-12 top-4 z-50 px-4 rtl">
        <div
          className="
            w-full max-w-xl mx-auto
            bg-white/95 backdrop-blur
            shadow-xl
            rounded-full
            px-4 h-12
            flex items-center gap-3
            border border-gray-200
          "
        >
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-3 flex-1 min-w-0"
          >
            <div className="shrink-0">
              <Search className="w-5 h-5 text-gray-500" />
            </div>

            <div className="flex-1 text-right min-w-0">
              <div className="text-sm text-gray-800 font-medium truncate">
                {activeSearchQuery ? activeSearchQuery : "جست‌وجو"}
              </div>
            </div>
          </button>

          {/* ✅ clear button only when we have an active search */}
          {activeSearchQuery && (
            <Button
              isIconOnly
              radius="full"
              size="sm"
              variant="light"
              onPress={clearSearchEverywhere}
              aria-label="پاک کردن جستجو"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* ------------------------------ */}
      {/* Search Overlay Page */}
      {/* ------------------------------ */}
      <div
        className={[
          "fixed inset-0 z-[70] bg-white rtl",
          "transition-all duration-200",
          isSearchOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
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
              <X className="w-5 h-5" />
            </Button>

            <div className="flex-1">
              <Input
                radius="full"
                size="lg"
                variant="bordered"
                placeholder={
                  searchTab === "events" ? "جستجوی رویداد..." : "جستجوی مکان..."
                }
                value={searchQuery}
                onValueChange={(v) => {
                  setSearchQuery(v);

                  // وقتی در places تایپ می‌کند، همزمان activeSearchQuery هم update شود
                  // (تا وقتی نتیجه آمد، سرچ بار بالا همان متن را نشان دهد)
                  if (searchTab === "places") {
                    setActiveSearchQuery(v.trim());
                  }
                }}
                startContent={<Search className="w-5 h-5 text-gray-500" />}
                endContent={
                  searchQuery ? (
                    <button
                      type="button"
                      className="p-1"
                      onClick={() => {
                        setSearchQuery("");
                        if (searchTab === "places") {
                          setActiveSearchQuery("");
                          setPlaceResults([]);
                        }
                      }}
                      aria-label="پاک کردن"
                    >
                      <X className="w-4 h-4 text-gray-500" />
                    </button>
                  ) : null
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearchEnter();
                  }
                }}
              />
            </div>
          </div>

          <div className="mt-4">
            <Tabs
              size="lg"
              selectedKey={searchTab}
              onSelectionChange={(k) => {
                setSearchTab(k as SearchTabKey);

                // اگر کاربر tab را از places به events برد و نمی‌خواهی activeSearchQuery پاک شود، دست نزن.
                // اینجا فقط رفتار منسجم می‌گذاریم: اگر رفت events، activeSearchQuery را دست نمی‌زنیم.
              }}
              color="success"
              radius="full"
              variant="underlined"
            >
              <Tab key="events" title="رویدادها" />
              <Tab key="places" title="جستجوی عمومی" />
            </Tabs>
          </div>

          <Divider className="my-4" />
        </div>

        <div
          className="px-4 pb-6 overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 170px)" }}
        >
          {/* Events Tab */}
          {searchTab === "events" && (
            <div className="space-y-3">
              <div className="text-xs text-gray-500">
                {searchQuery.trim().length < 2
                  ? "برای شروع، حداقل ۲ حرف تایپ کن."
                  : `نتایج: ${eventSearchResults.length}`}
              </div>

              {eventSearchResults.length > 0 && (
                <Listbox
                  aria-label="نتایج رویداد"
                  selectionMode="single"
                  className="bg-white"
                >
                  {eventSearchResults.map((ev) => (
                    <ListboxItem
                      key={`ev-${ev.id}`}
                      textValue={ev.name}
                      onClick={() => onSelectEvent(ev)}
                      className="py-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-900 truncate">
                            {ev.name}
                          </div>
                          <div className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                            {ev.description || "بدون توضیحات"}
                          </div>
                        </div>
                        <div className="shrink-0">
                          <div className="w-9 h-9 rounded-full border border-gray-200 bg-white flex items-center justify-center">
                            {ev.activity && (
                              <ActivityIcon
                                type={ev.activity.id as any}
                                className="w-5 h-5 text-sky-600"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </ListboxItem>
                  ))}
                </Listbox>
              )}

              {searchQuery.trim().length >= 2 &&
                eventSearchResults.length === 0 && (
                  <div className="text-sm text-gray-600">
                    نتیجه‌ای برای این عبارت پیدا نشد.
                  </div>
                )}
            </div>
          )}

          {/* Places Tab */}
          {searchTab === "places" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  {searchQuery.trim().length < 2
                    ? "برای شروع، حداقل ۲ حرف تایپ کن."
                    : isSearchingPlaces
                    ? "در حال جستجو..."
                    : placesError
                    ? placesError
                    : `نتایج نزدیک: ${placeResults.length}`}
                </div>
              </div>

              {placeResults.length > 0 && (
                <Listbox aria-label="نتایج مکان" selectionMode="single">
                  {placeResults.map((p) => (
                    <ListboxItem
                      key={`pl-${p.id}`}
                      textValue={p.name}
                      className="py-3"
                      onClick={() => {
                        flyTo(p.lng, p.lat, 15);
                        closeSearchOverlay();
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 pt-1">
                          <RedPin size={26} />
                        </div>
                        <div className="flex-1 min-w-0">
                          {/* نام */}
                          <div
                            className="font-semibold text-sm text-gray-900 truncate"
                            style={{ direction: "rtl" }}
                          >
                            {p.name}
                          </div>

                          {/* فاصله */}
                          <div className="text-[11px] text-gray-500 mt-1">
                            {formatDistance(p.distanceKm) ?? ""}
                          </div>

                          {/* آدرس */}
                          {getPlaceFullAddress(p) && (
                            <div
                              className="mt-0.5"
                              style={{ direction: "rtl" }}
                            >
                              <div
                                className="
          text-[11px]
          text-gray-600
          overflow-hidden
          text-ellipsis
          whitespace-nowrap
        "
                              >
                                {getPlaceFullAddress(p)}
                              </div>
                            </div>
                          )}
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
                    نتیجه‌ای برای این عبارت پیدا نشد.
                  </div>
                )}

              <Divider className="my-4" />

              <div className="text-[11px] text-gray-500 leading-5">
                نتایج به ترتیب نزدیک‌ترین مکان‌ها نمایش داده می‌شوند و روی نقشه
                با پین قرمز مشخص هستند.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------ */}
      {/* Place Details BottomSheet (clean fields) */}
      {/* ------------------------------ */}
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
                {/* {activePlaceDetails
                  ? pickLocalName(activePlaceDetails, activePlace?.name)
                  : activePlace?.name || "جزئیات مکان"} */}
                {activePlace?.name}
              </h3>

              {activePlace && (
                <div className="text-[11px] text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
                  <span>{formatDistance(activePlace.distanceKm) ?? ""}</span>
                  <span className="opacity-60">
                    lat: {activePlace.lat.toFixed(5)} | lng:{" "}
                    {activePlace.lng.toFixed(5)}
                  </span>
                </div>
              )}
            </div>
            <div className="shrink-0">
              <RedPin size={30} />
            </div>
          </div>

          {/* <Divider /> */}

          {isLoadingPlaceDetails && (
            <div className="text-sm text-gray-600">در حال دریافت جزئیات...</div>
          )}

          {!isLoadingPlaceDetails && activePlaceDetails?.error && (
            <div className="text-sm text-red-500">
              {activePlaceDetails.error}
            </div>
          )}

          {!isLoadingPlaceDetails &&
            activePlaceDetails &&
            !activePlaceDetails?.error && (
              <div className="space-y-3">
                {/* Key fields */}
                <div className="p-3 rounded-xl border border-gray-200 bg-white space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-gray-900">
                      {pickLocalName(activePlaceDetails, activePlace?.name)}
                      {/* {activePlace?.name} */}
                    </div>
                    {/* <div className="text-[11px] text-gray-500">
                    OSM: {String(activePlaceDetails?.osm_type ?? "-")}
                    {activePlaceDetails?.osm_id ? `/${activePlaceDetails.osm_id}` : ""}
                  </div> */}
                  </div>

                  <div className="text-[12px] text-gray-700 flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                      دسته: {String(activePlaceDetails?.category ?? "-")}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                      نوع: {String(activePlaceDetails?.type ?? "-")}
                    </span>
                    {/* {activePlaceDetails?.admin_level !== undefined && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                      سطح: {String(activePlaceDetails.admin_level)}
                    </span>
                  )} */}
                  </div>

                  {(activePlace?.raw?.fullFaAddress as string) && (
                    <div className="text-[12px] text-gray-700 leading-6">
                      <span className="text-gray-500">آدرس:</span>{" "}
                      {String(activePlace?.raw.fullFaAddress)}
                    </div>
                  )}

                  {/* {activePlaceDetails?.country_code && (
                  <div className="text-[12px] text-gray-700">
                    <span className="text-gray-500">کشور:</span>{" "}
                    {String(activePlaceDetails.country_code).toUpperCase()}
                  </div>
                )} */}
                </div>

                {/* <div className="text-[11px] text-gray-500">
                این اطلاعات از OpenStreetMap/Nominatim دریافت شده است.
              </div> */}
              </div>
            )}

          {!isLoadingPlaceDetails && !activePlaceDetails && (
            <div className="text-sm text-gray-600">
              داده‌ای برای نمایش موجود نیست.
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
