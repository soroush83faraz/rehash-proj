"use client";

import { useEffect, useState, useMemo } from "react";
import { Chip } from "@heroui/react";
import { apiFetch } from "@/lib/api";

type ActivityCategory = "sports" | "fun" | "intellectual";

type BackendActivity = {
  id: string;
  name: string;
  showcaseImageUrl: string;
};

type BackendKey = "SPORTS" | "FUN" | "INTELLECTUAL";

type BackendResponse = {
  message: string;
  data: Partial<Record<BackendKey, BackendActivity[]>>;
};

type OptionsState = Record<ActivityCategory, BackendActivity[]>;

type Props = {
  category: ActivityCategory | "";
  value: string; // ✅ activityId
  error?: string;
  onChange: (activityId: string) => void;
};

const KEY_TO_CATEGORY: Record<BackendKey, ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

export default function SubcategoryField({ category, value, error, onChange }: Props) {
  const [options, setOptions] = useState<OptionsState>({
    sports: [],
    fun: [],
    intellectual: [],
  });

  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        setIsLoading(true);
        setFetchError(null);

        const res = await apiFetch("/activities");
        const json: BackendResponse = await res.json();

        if (cancelled) return;

        const grouped: OptionsState = {
          sports: [],
          fun: [],
          intellectual: [],
        };

        const dataObj = json?.data ?? {};

        (Object.entries(dataObj) as [BackendKey, BackendActivity[]][]).forEach(([key, arr]) => {
          const cat = KEY_TO_CATEGORY[key];
          if (!cat || !Array.isArray(arr)) return;

          arr.forEach((item) => {
            if (item?.id && item?.name) {
              grouped[cat].push(item);
            }
          });
        });

        setOptions(grouped);
      } catch (err) {
        console.error("Error fetching activities:", err);
        if (!cancelled) setFetchError("خطا در دریافت لیست فعالیت‌ها");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = category ? options[category] : [];

  // برای نمایش نام انتخاب شده (اختیاری)
  const selectedName = useMemo(() => {
    if (!value) return "";
    const all = [...options.sports, ...options.fun, ...options.intellectual];
    return all.find((x) => x.id === value)?.name ?? "";
  }, [value, options]);

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        نوع فعالیت (جزئی‌تر) <span className="text-red-500">*</span>
      </label>

      {!category ? (
        <p className="text-xs text-gray-500">
          ابتدا دسته کلی فعالیت را انتخاب کن تا پیشنهادها نمایش داده شوند.
        </p>
      ) : (
        <>
          <p className="text-xs text-gray-500 mb-2">
            یکی از گزینه‌های پیشنهادی را انتخاب کن.
          </p>

          {isLoading && (
            <p className="text-[11px] text-gray-400 mb-1">در حال گرفتن لیست فعالیت‌ها…</p>
          )}

          {fetchError && <p className="text-[11px] text-red-500 mb-1">{fetchError}</p>}

          {!!selectedName && (
            <p className="text-[11px] text-gray-500 mb-2">
              انتخاب شده: <span className="font-medium">{selectedName}</span>
            </p>
          )}

          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {items.map((item) => {
              const selected = value === item.id;
              return (
                <Chip
                  key={item.id}
                  onClick={() => onChange(item.id)} // ✅ set activityId
                  variant={selected ? "solid" : "bordered"}
                  color={selected ? "success" : "default"}
                  className="cursor-pointer text-xs px-3 py-1"
                >
                  {item.name} {/* ✅ display name */}
                </Chip>
              );
            })}
          </div>
        </>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
