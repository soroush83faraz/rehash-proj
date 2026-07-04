"use client";

import { Avatar } from "@heroui/react";
import { Trash2 } from "lucide-react";
import StarRating from "@/components/ui/feedback/StarRating";

/**
 * A single event review: avatar + name + stars + Jalali date + comment.
 * `dateLabel` is expected pre-formatted (Jalali) by the caller.
 * When `onDelete` is provided (the caller's own review), a small delete
 * affordance appears in the corner.
 */
export default function ReviewCard({
  name,
  avatarUrl,
  rating,
  dateLabel,
  comment,
  onDelete,
  deleting = false,
}: {
  name: string;
  avatarUrl?: string;
  rating: number;
  dateLabel?: string;
  comment?: string;
  onDelete?: () => void;
  deleting?: boolean;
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
            <div className="flex shrink-0 items-center gap-2">
              {dateLabel && (
                <span className="text-micro text-content-muted">{dateLabel}</span>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={deleting}
                  aria-label="حذف نظر"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-content-muted transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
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
