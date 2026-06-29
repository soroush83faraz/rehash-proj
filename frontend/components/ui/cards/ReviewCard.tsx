"use client";

import { Avatar } from "@heroui/react";
import StarRating from "@/components/ui/feedback/StarRating";

/**
 * A single event review: avatar + name + stars + Jalali date + comment.
 * `dateLabel` is expected pre-formatted (Jalali) by the caller.
 */
export default function ReviewCard({
  name,
  avatarUrl,
  rating,
  dateLabel,
  comment,
}: {
  name: string;
  avatarUrl?: string;
  rating: number;
  dateLabel?: string;
  comment?: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] bg-surface p-4 shadow-elev-1">
      <div className="flex items-start gap-3">
        <Avatar src={avatarUrl} name={name} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-subhead font-semibold text-content">
              {name}
            </span>
            {dateLabel && (
              <span className="shrink-0 text-micro text-content-muted">
                {dateLabel}
              </span>
            )}
          </div>
          <StarRating value={rating} size="sm" className="mt-1" />
          {comment && (
            <p className="mt-2 text-body leading-relaxed text-content/90">
              {comment}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
