"use client";

import React, { useEffect, useRef } from "react";
import type { ActivityCategory, MemberFilter } from "@/types/event";
import { useNearbyInfiniteEvents } from "@/hooks/useNearbyInfiniteEvents";

import { Spinner } from "@heroui/react";
import NearActivitiesList from "@/components/ui/NearActivitiesList";

type DateFilter = null | { from?: string; to?: string };

type Props = {
  lat: number;
  long: number;
  dist: number;

  selectedActivities: string[];
  selectedType?: ActivityCategory | "" | undefined; // ✅ مهم
  excludePast: boolean;
  memberFilter: MemberFilter;
  activeDateFilter: DateFilter;

  limit?: number;
};

export default function NearbyActivitiesDynamic(props: Props) {
  const { events, loading, loadingMore, hasMore, error, loadMore } =
    useNearbyInfiniteEvents(props);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { root: null, rootMargin: "600px 0px", threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  return (
    <div>
      {loading && events.length === 0 ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
          <Spinner />
        </div>
      ) : (
        <NearActivitiesList activities={events} />
      )}

      <div ref={sentinelRef} style={{ height: 1 }} />

      <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
        {loadingMore ? (
          <Spinner />
        ) : !hasMore ? (
          <span>مورد دیگری وجود ندارد</span>
        ) : null}
      </div>

      {error ? (
        <div style={{ padding: 12 }}>
          <div style={{ color: "var(--danger, #c00)" }}>{error}</div>
        </div>
      ) : null}
    </div>
  );
}
