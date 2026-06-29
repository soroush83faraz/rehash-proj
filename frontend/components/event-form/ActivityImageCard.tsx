"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ActivityIcon } from "@/components/ui/icons/Icons";
import type { ActivityItem } from "@/store/activities";

/**
 * Single-select activity card: square showcase image + name. Selected = gold ring
 * + tint + check badge. If the image is missing or fails to load, falls back to a
 * Haze well with the per-activity icon so the grid never shows broken images.
 */
export default function ActivityImageCard({
  activity,
  selected,
  onSelect,
}: {
  activity: ActivityItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = activity.showcaseImageUrl;
  const showImage = !!src && !imgFailed;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-[var(--radius-lg)] bg-surface text-right transition-all duration-[var(--dur-base)] active:scale-[0.98] ${
        selected
          ? "ring-2 ring-accent"
          : "ring-1 ring-line hover:ring-content-muted"
      }`}
    >
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: "1" }}>
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={activity.name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-[var(--dur-slow)] group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-haze">
            <ActivityIcon
              type={activity.id as never}
              className="h-10 w-10 text-content-muted"
            />
          </div>
        )}

        {selected && <div className="pointer-events-none absolute inset-0 bg-accent/15" />}
        {selected && (
          <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-on-accent shadow-elev-1">
            <Check className="h-4 w-4" strokeWidth={3} />
          </div>
        )}
      </div>

      <div className="px-2.5 py-2">
        <span className="line-clamp-1 text-label font-semibold text-content">
          {activity.name}
        </span>
      </div>
    </button>
  );
}
