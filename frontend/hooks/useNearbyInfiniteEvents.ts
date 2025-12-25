"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActivityCategory, MemberFilter, Event } from "@/types/event";
import type { SearchEventsRequest } from "@/types/nearby-events";
import { mapApiItemToEvent } from "@/types/nearby-events";
import { apiFetch } from "@/lib/api";
import type { SearchEventsResponseItem } from "@/types/nearby-events";

type DateFilter = null | { from?: string; to?: string };

type Params = {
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

type State = {
  events: Event[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
};

export function useNearbyInfiniteEvents(params: Params) {
  const limit = params.limit ?? 20;

  const [state, setState] = useState<State>({
    events: [],
    loading: false,
    loadingMore: false,
    error: null,
    hasMore: true,
  });

  const cursorRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const filterKey = useMemo(() => {
    return JSON.stringify({
      lat: params.lat,
      long: params.long,
      dist: params.dist,
      selectedActivities: params.selectedActivities,
      selectedType: params.selectedType ?? "",
      excludePast: params.excludePast,
      memberFilter: params.memberFilter,
      activeDateFilter: params.activeDateFilter,
      limit,
    });
  }, [
    params.lat,
    params.long,
    params.dist,
    params.selectedActivities,
    params.selectedType,
    params.excludePast,
    params.memberFilter,
    params.activeDateFilter,
    limit,
  ]);

  const buildBody = useCallback(
    (cursor: number): SearchEventsRequest => {
      const is_member =
        params.memberFilter === "MEMBER"
          ? true
          : params.memberFilter === "NOT_MEMBER"
          ? false
          : null;

      const body: SearchEventsRequest = {
        location: { lat: params.lat, long: params.long, dist: params.dist },
        filter: { excludePast: params.excludePast },
        pagination: { cursor, limit },
        fields: [
          "id",
          "name",
          "description",
          "startTime",
          "participantCount",
          "maxParticipants",
          "activity",
          "location",
          "isMember",
          "isHost",
          "icon",
        ],
      };

      if (params.selectedActivities?.length) {
        body.filter!.activity = params.selectedActivities;
      }

      // ✅ اینجا دیگر مقایسه ActivityCategory با "" نداریم
      if (params.selectedType) {
        body.filter!.type = params.selectedType;
      }

      const from = params.activeDateFilter?.from;
      const to = params.activeDateFilter?.to;
      if (from && to) {
        body.filter!.dateFrom = from;
        body.filter!.dateTo = to;
      }

      if (is_member !== null) {
        body.filter!.is_member = is_member;
      }

      return body;
    },
    [
      params.lat,
      params.long,
      params.dist,
      params.selectedActivities,
      params.selectedType,
      params.excludePast,
      params.memberFilter,
      params.activeDateFilter,
      limit,
    ]
  );

  const fetchPage = useCallback(
    async (mode: "initial" | "more") => {
      if (inFlightRef.current) return;
      if (mode === "more" && !state.hasMore) return;

      inFlightRef.current = true;
      setState((s) => ({
        ...s,
        error: null,
        loading: mode === "initial",
        loadingMore: mode === "more",
      }));

      try {
        const cursor = cursorRef.current;
        const body = buildBody(cursor);

        const res = await apiFetch(`/events/search`, {
          method: "POST",
          body: JSON.stringify(body),
        });

        // اگر apiFetch شما Response برمی‌گرداند، این را جایگزین کن:
        // const data = await res.json();

        const data: SearchEventsResponseItem[] = await res.json();
        const mapped: Event[] = (data ?? []).map(mapApiItemToEvent);

        // cursor را offset فرض می‌کنیم
        cursorRef.current = cursor + mapped.length;

        setState((s) => {
          const prev = mode === "initial" ? [] : s.events;
          const seen = new Set(prev.map((x) => x.id));
          const merged = [
            ...prev,
            ...mapped.filter((x: any) => !seen.has(x.id)),
          ];

          const hasMore = mapped.length === limit;

          return {
            ...s,
            events: merged,
            hasMore,
            loading: false,
            loadingMore: false,
          };
        });
      } catch (err: any) {
        setState((s) => ({
          ...s,
          loading: false,
          loadingMore: false,
          error: err?.message ?? "Failed to load events",
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [buildBody, limit, state.hasMore]
  );

  const resetAndFetch = useCallback(() => {
    cursorRef.current = 0;
    setState({
      events: [],
      loading: true,
      loadingMore: false,
      error: null,
      hasMore: true,
    });
    fetchPage("initial");
  }, [fetchPage]);

  useEffect(() => {
    resetAndFetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  const loadMore = useCallback(() => fetchPage("more"), [fetchPage]);

  return {
    events: state.events,
    loading: state.loading,
    loadingMore: state.loadingMore,
    hasMore: state.hasMore,
    error: state.error,
    loadMore,
    reset: resetAndFetch,
  };
}
