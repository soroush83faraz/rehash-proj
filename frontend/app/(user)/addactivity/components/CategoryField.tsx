"use client";

import { useEffect, useState } from "react";
import { Select, SelectItem } from "@heroui/react";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type ActivityCategory = "sports" | "fun" | "intellectual";

type BackendActivity = {
  id: string;
  type: "SPORTS" | "FUN" | "INTELLECTUAL";
  name: string;
};

type Props = {
  value: ActivityCategory | "";
  error?: string;
  onChange: (v: ActivityCategory) => void;
};

const TYPE_MAP: Record<BackendActivity["type"], ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

export default function CategoryField({ value, error, onChange }: Props) {
  const [categories, setCategories] = useState<
    { key: ActivityCategory; label: string }[]
  >([]);

  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const { setAuth } = useAuthStore();

  useEffect(() => {
    let cancelled = false;

    async function fetchCategories() {
      try {
        setIsLoading(true);
        setFetchError(null);

        // TEMP TOKEN (after login remove this)
        setAuth(
          "***REMOVED-JWT***"
        );

        const res = await apiFetch("/activities/get-all-activities");
        const json = await res.json();

        if (cancelled) return;

        const list: BackendActivity[] = json?.data ?? [];

        // ساخت سه دسته اصلی با وجود داشتن فعالیت
        const grouped: Record<ActivityCategory, boolean> = {
          sports: false,
          fun: false,
          intellectual: false,
        };

        list.forEach((item) => {
          const mappedType = TYPE_MAP[item.type];
          grouped[mappedType] = true;
        });

        const formattedCategories: { key: ActivityCategory; label: string }[] = [];

        if (grouped.sports) {
          formattedCategories.push({
            key: "sports",
            label: "فعالیت‌های ورزشی",
          });
        }
        if (grouped.fun) {
          formattedCategories.push({
            key: "fun",
            label: "فعالیت‌های خوش‌گذرونی",
          });
        }
        if (grouped.intellectual) {
          formattedCategories.push({
            key: "intellectual",
            label: "فعالیت‌های فکری",
          });
        }

        setCategories(formattedCategories);
      } catch (err) {
        console.error(err);
        if (!cancelled) setFetchError("خطا در دریافت دسته‌بندی‌ها");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">

      <label className="block text-sm font-medium mb-2">
        نوع فعالیت <span className="text-red-500">*</span>
      </label>

      {isLoading && (
        <p className="text-[11px] text-gray-400 mb-1">در حال دریافت دسته‌ها…</p>
      )}

      {fetchError && (
        <p className="text-[11px] text-red-500 mb-1">{fetchError}</p>
      )}

      <Select
        selectedKeys={value ? [value] : []}
        onSelectionChange={(keys) => {
          const [first] = Array.from(keys) as ActivityCategory[];
          if (first) onChange(first);
        }}
        placeholder="انتخاب کنید"
        radius="lg"
        isDisabled={isLoading}
        classNames={{
          trigger:
            "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
          value: "text-right",
        }}
      >
        {categories.map((cat) => (
          <SelectItem key={cat.key}>{cat.label}</SelectItem>
        ))}
      </Select>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
