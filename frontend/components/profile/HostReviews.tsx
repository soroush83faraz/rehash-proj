"use client";

import { useEffect, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { apiFetch } from "@/lib/api";
import ReviewCard from "@/components/ui/cards/ReviewCard";
import StarRating from "@/components/ui/feedback/StarRating";
import EmptyState from "@/components/ui/feedback/EmptyState";
import RehashBottomSheetScrollable from "@/components/ui/drawer/RehashBottomSheetScrollable";
import ProfileSection from "./ProfileSection";
import { formatJalali, faNum } from "@/lib/date";
import type { HostRating, HostReview } from "@/lib/profileTypes";

const PREVIEW = 3;

/**
 * Reviews a host has RECEIVED. Shows an aggregate rating + up to 3 review cards,
 * with a "see all" sheet that pages through the rest. Self-fetching and
 * fail-safe: hides entirely if the endpoint isn't live yet.
 * `base` is "/profile/me" or "/profile/<memberId>".
 */
export default function HostReviews({
  base,
  rating,
}: {
  base: string;
  rating: HostRating | null;
}) {
  const [reviews, setReviews] = useState<HostReview[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`${base}/reviews?limit=${PREVIEW}`);
        if (!res.ok) {
          if (!cancelled) setFailed(true);
          return;
        }
        const json = await res.json();
        if (!cancelled) setReviews(Array.isArray(json?.reviews) ? json.reviews : []);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [base]);

  if (failed) return null;

  if (reviews == null) {
    return (
      <ProfileSection title="نظرها">
        <div className="h-24 animate-pulse rounded-[var(--radius-lg)] bg-surface shadow-elev-1" />
      </ProfileSection>
    );
  }

  const total = rating?.count ?? reviews.length;
  const hasMore = total > reviews.length;

  return (
    <ProfileSection
      title="نظرها"
      right={
        rating ? (
          <StarRating value={rating.average} count={rating.count} size="sm" showValue />
        ) : undefined
      }
    >
      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-7 w-7" />}
          title="هنوز نظری ثبت نشده"
          description="پس از پایان رویدادها، شرکت‌کننده‌ها می‌توانند نظر بدهند."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <ReviewCard
              key={r.id}
              name={r.reviewer.name}
              avatarUrl={r.reviewer.avatarUrl ?? undefined}
              rating={r.rating}
              dateLabel={formatJalali(r.createdAt)}
              comment={r.description ?? undefined}
            />
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="w-full rounded-[var(--radius-lg)] bg-haze py-3 text-label font-semibold text-content transition-colors hover:bg-content/5"
            >
              همه نظرها ({faNum(total)})
            </button>
          )}
        </div>
      )}

      <ReviewsSheet base={base} isOpen={sheetOpen} onClose={() => setSheetOpen(false)} />
    </ProfileSection>
  );
}

function ReviewsSheet({
  base,
  isOpen,
  onClose,
}: {
  base: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<HostReview[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);

  const load = async (nextCursor: string | null, reset: boolean) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: "10" });
      if (!reset && nextCursor) q.set("cursor", nextCursor);
      const res = await apiFetch(`${base}/reviews?${q.toString()}`);
      if (!res.ok) {
        setDone(true);
        return;
      }
      const json = await res.json();
      const page: HostReview[] = Array.isArray(json?.reviews) ? json.reviews : [];
      setItems((prev) => (reset ? page : [...prev, ...page]));
      setCursor(json?.nextCursor ?? null);
      if (!json?.nextCursor) setDone(true);
    } catch {
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !started) {
      setStarted(true);
      setItems([]);
      setCursor(null);
      setDone(false);
      load(null, true);
    }
    if (!isOpen && started) setStarted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <RehashBottomSheetScrollable isOpen={isOpen} onClose={onClose}>
      <div dir="rtl" className="px-4 pb-8">
        <h3 className="mb-3 font-display text-heading font-bold text-content">همه نظرها</h3>
        <div className="space-y-3">
          {items.map((r) => (
            <ReviewCard
              key={r.id}
              name={r.reviewer.name}
              avatarUrl={r.reviewer.avatarUrl ?? undefined}
              rating={r.rating}
              dateLabel={formatJalali(r.createdAt)}
              comment={r.description ?? undefined}
            />
          ))}
        </div>
        {!done && (
          <button
            type="button"
            onClick={() => load(cursor, false)}
            disabled={loading}
            className="mt-4 w-full rounded-[var(--radius-lg)] bg-haze py-3 text-label font-semibold text-content disabled:opacity-50"
          >
            {loading ? "در حال بارگذاری…" : "بارگذاری بیشتر"}
          </button>
        )}
        {done && items.length === 0 && !loading && (
          <p className="py-8 text-center text-body text-content-muted">نظری برای نمایش نیست.</p>
        )}
      </div>
    </RehashBottomSheetScrollable>
  );
}
