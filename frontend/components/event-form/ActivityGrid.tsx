"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import FilterChip from "@/components/ui/forms/FilterChip";
import EmptyState from "@/components/ui/feedback/EmptyState";
import Skeleton from "@/components/ui/feedback/Skeleton";
import RehashButton from "@/components/ui/buttons/RehashButton";
import ActivityImageCard from "./ActivityImageCard";
import type { ActivitiesByCategory, ActivityCategory } from "@/store/activities";

const TABS: { id: ActivityCategory | "ALL"; label: string }[] = [
  { id: "ALL", label: "همه" },
  { id: "SPORTS", label: "ورزشی" },
  { id: "FUN", label: "تفریحی" },
  { id: "INTELLECTUAL", label: "فکری" },
];
const CATS: ActivityCategory[] = ["SPORTS", "FUN", "INTELLECTUAL"];

/**
 * Image-card activity picker: category tabs + 2-col single-select grid. Emits the
 * chosen activityId. Auto-selects the tab holding a prefilled value (edit). Shows
 * skeletons while loading and an EmptyState (with retry) when nothing is available.
 */
export default function ActivityGrid({
  activities,
  loading,
  value,
  onChange,
  onRetry,
  autoTab = false,
}: {
  activities: ActivitiesByCategory | null;
  loading: boolean;
  value: string;
  onChange: (activityId: string) => void;
  onRetry?: () => void;
  autoTab?: boolean; // edit prefill: jump to the prefilled activity's tab ONCE
}) {
  const [tab, setTab] = useState<ActivityCategory | "ALL">("ALL");
  const autoTabbed = useRef(false);

  // edit only: jump to the prefilled value's category tab a single time (so fresh
  // selections on the "همه" tab don't yank the grid to another tab).
  useEffect(() => {
    if (!autoTab || autoTabbed.current) return;
    if (!value || !activities) return;
    const cat = CATS.find((c) => (activities[c] ?? []).some((a) => a.id === value));
    if (cat) {
      setTab(cat);
      autoTabbed.current = true;
    }
  }, [autoTab, value, activities]);

  const items = useMemo(() => {
    if (!activities) return [];
    if (tab === "ALL") return CATS.flatMap((c) => activities[c] ?? []);
    return activities[tab] ?? [];
  }, [activities, tab]);

  const isEmpty = !loading && (!activities || CATS.every((c) => (activities[c] ?? []).length === 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <FilterChip
            key={t.id}
            label={t.label}
            selected={tab === t.id}
            onToggle={() => setTab(t.id)}
          />
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} rounded="lg" className="aspect-square w-full" />
          ))}
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="فعالیتی پیدا نشد"
          description="فهرست فعالیت‌ها بارگذاری نشد. اتصال را بررسی کن و دوباره تلاش کن."
          action={
            onRetry ? (
              <RehashButton text="تلاش دوباره" customColor="white" customSize="small" isFullWidth={false} onPress={onRetry} />
            ) : undefined
          }
        />
      ) : (
        <div role="radiogroup" aria-label="نوع فعالیت" className="grid grid-cols-2 gap-3">
          {items.map((a) => (
            <ActivityImageCard
              key={a.id}
              activity={a}
              selected={value === a.id}
              onSelect={() => onChange(a.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
