"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Search } from "lucide-react";
import EmptyState from "@/components/ui/feedback/EmptyState";
import Skeleton from "@/components/ui/feedback/Skeleton";
import RehashButton from "@/components/ui/buttons/RehashButton";
import type { ActivitiesByCategory, ActivityCategory, ActivityItem } from "@/store/activities";
import ActivityScroller from "./ActivityScroller";
import type { GalleryItem } from "./CircularGallery";

const CircularGallery = dynamic(() => import("./CircularGallery"), { ssr: false });

const TABS: { id: ActivityCategory; label: string }[] = [
  { id: "SPORTS", label: "ورزشی" },
  { id: "FUN", label: "تفریحی" },
  { id: "INTELLECTUAL", label: "فکری" },
];

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(
      (window as any).WebGLRenderingContext &&
      (c.getContext("webgl") || c.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

let PLACEHOLDER = "";
function placeholder(): string {
  if (PLACEHOLDER) return PLACEHOLDER;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#10243f";
    ctx.fillRect(0, 0, 8, 8);
    PLACEHOLDER = c.toDataURL();
  } catch {
    PLACEHOLDER = "";
  }
  return PLACEHOLDER;
}

/**
 * Activity picker as a swipeable gallery. Category tabs (ورزشی/تفریحی/فکری — no
 * "همه"); the card swiped to center is the selected رویداد. Uses the WebGL
 * CircularGallery when available, else a CSS snap-scroll fallback (same contract).
 */
export default function ActivityGallery({
  activities,
  loading,
  value,
  onChange,
  onRetry,
}: {
  activities: ActivitiesByCategory | null;
  loading: boolean;
  value: string;
  onChange: (activityId: string) => void;
  onRetry?: () => void;
}) {
  const [tab, setTab] = useState<ActivityCategory>("SPORTS");
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const prefilled = useRef(false);
  const { resolvedTheme } = useTheme();
  // labels sit on the page background, so colour them per theme for contrast
  const labelColor = resolvedTheme === "dark" ? "#ecf2fa" : "#0e1e3c";

  useEffect(() => {
    setWebgl(hasWebGL());
  }, []);

  // edit prefill: jump to the prefilled value's category once
  useEffect(() => {
    if (prefilled.current || !value || !activities) return;
    const cat = TABS.find((t) => (activities[t.id] ?? []).some((a) => a.id === value));
    if (cat) {
      setTab(cat.id);
      prefilled.current = true;
    }
  }, [value, activities]);

  const items: ActivityItem[] = useMemo(
    () => (activities ? activities[tab] ?? [] : []),
    [activities, tab]
  );

  // gallery items need an image (WebGL textures); fall back to a navy placeholder
  const galleryItems: GalleryItem[] = useMemo(
    () => items.map((a) => ({ image: a.showcaseImageUrl || placeholder(), text: a.name })),
    [items]
  );

  const initialIndex = Math.max(0, items.findIndex((a) => a.id === value));
  const selectedName = items.find((a) => a.id === value)?.name;

  const isEmpty = !loading && (!activities || TABS.every((t) => (activities[t.id] ?? []).length === 0));

  function switchTab(id: ActivityCategory) {
    if (id === tab) return;
    setTab(id);
    const first = (activities?.[id] ?? [])[0];
    if (first) onChange(first.id); // selecting a category selects its first رویداد
  }

  return (
    <div className="space-y-3">
      {/* category tabs (no همه) */}
      <div className="flex justify-center gap-2 px-4">
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-label font-semibold transition-colors ${
                on ? "bg-accent text-on-accent" : "bg-haze text-content-muted hover:text-content"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading || webgl === null ? (
        <div className="flex h-[300px] items-center justify-center gap-3 px-6">
          <Skeleton rounded="lg" className="h-[220px] w-[150px] shrink-0 scale-90 opacity-70" />
          <Skeleton rounded="lg" className="h-[260px] w-[180px] shrink-0" />
          <Skeleton rounded="lg" className="h-[220px] w-[150px] shrink-0 scale-90 opacity-70" />
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="رویدادی پیدا نشد"
          description="فهرست رویدادها بارگذاری نشد. اتصال را بررسی کن و دوباره تلاش کن."
          action={
            onRetry ? (
              <RehashButton text="تلاش دوباره" customColor="white" customSize="small" isFullWidth={false} onPress={onRetry} />
            ) : undefined
          }
        />
      ) : items.length === 0 ? (
        <div className="flex h-[300px] items-center justify-center">
          <span className="text-caption text-content-muted">موردی در این دسته نیست.</span>
        </div>
      ) : (
        <>
          <div className="relative h-[300px] w-full" style={{ touchAction: "pan-y" }}>
            {webgl ? (
              <CircularGallery
                key={`${tab}-${resolvedTheme}`}
                items={galleryItems}
                initialIndex={initialIndex}
                onActiveChange={(i) => {
                  const a = items[i];
                  if (a && a.id !== value) onChange(a.id);
                }}
                textColor={labelColor}
                bend={2.4}
                borderRadius={0.06}
                scrollEase={0.04}
              />
            ) : (
              <ActivityScroller
                items={items}
                value={value}
                onChange={onChange}
                initialIndex={initialIndex}
              />
            )}
          </div>

          {/* selected رویداد name */}
          <p className="text-center text-heading font-bold text-content">
            {selectedName || "بکش و انتخاب کن"}
          </p>
        </>
      )}
    </div>
  );
}
