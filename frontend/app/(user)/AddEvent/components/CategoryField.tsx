"use client";

import { useEffect, useState } from "react";
import { Select, SelectItem } from "@heroui/react";
import { apiFetch } from "@/lib/api";
import RehashLabel from "@/components/ui/typography/RehashLabel";

type ActivityCategory = "sports" | "fun" | "intellectual";

type BackendActivity = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type BackendKey = "SPORTS" | "FUN" | "INTELLECTUAL";

type BackendResponse = {
  message: string;
  data: Partial<Record<BackendKey, BackendActivity[]>>;
};

type Props = {
  value: ActivityCategory | "";
  error?: string;
  onChange: (v: ActivityCategory) => void;
};

const KEY_TO_CATEGORY: Record<BackendKey, ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  sports: "فعالیت‌های ورزشی",
  fun: "فعالیت‌های خوش‌گذرونی",
  intellectual: "فعالیت‌های فکری",
};

export default function CategoryField({ value, error, onChange }: Props) {
  const [categories, setCategories] = useState<
    { key: ActivityCategory; label: string }[]
  >([]);

  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchCategories() {
      try {
        setIsLoading(true);
        setFetchError(null);

        const res = await apiFetch("/activities", { method: "GET" });
        const json: BackendResponse = await res.json();

        if (cancelled) return;

        const dataObj = json?.data ?? {};

        const grouped: Record<ActivityCategory, boolean> = {
          sports: false,
          fun: false,
          intellectual: false,
        };

        (Object.entries(dataObj) as [BackendKey, BackendActivity[]][])
          .forEach(([key, arr]) => {
            const cat = KEY_TO_CATEGORY[key];
            if (!cat) return;
            if (Array.isArray(arr) && arr.length > 0) grouped[cat] = true;
          });

        const formatted: { key: ActivityCategory; label: string }[] = [];

        (Object.keys(grouped) as ActivityCategory[]).forEach((cat) => {
          if (grouped[cat]) {
            formatted.push({ key: cat, label: CATEGORY_LABEL[cat] });
          }
        });

        setCategories(formatted);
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
    <section className="bg-surface rounded-2xl p-4 border border-line">
      <RehashLabel required>نوع فعالیت</RehashLabel>

      {isLoading && (
        <p className="text-[11px] text-content-muted mb-1">در حال دریافت دسته‌ها…</p>
      )}

      {fetchError && (
        <p className="text-[11px] text-danger mb-1">{fetchError}</p>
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
            "bg-surface border border-line hover:border-content-muted data-[focus-visible=true]:border-accent data-[open=true]:border-accent",
          value: "text-right text-content",
          listboxWrapper: "bg-elevated",
        }}
      >
        {categories.map((cat) => (
          <SelectItem key={cat.key}>{cat.label}</SelectItem>
        ))}
      </Select>

      {error && <p className="text-danger text-xs mt-1">{error}</p>}
    </section>
  );
}
