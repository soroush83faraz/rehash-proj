"use client";

import { useEffect, useState } from "react";
import { Chip, Input } from "@heroui/react";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

// اگر جای دیگه تعریف شده، این type رو از همون‌جا import کن
type ActivityCategory = "sports" | "fun" | "intellectual";

// شکل دیتای برگردونده شده از بک‌اند
type ActivityTemplate = {
  id: string;
  type: "SPORTS" | "FUN" | "INTELLECTUAL";
  name: string;
  showcaseImageUrl: string;
};

type OptionsState = Record<ActivityCategory, string[]>;

type Props = {
  category: ActivityCategory | "";
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

const TYPE_MAP: Record<ActivityTemplate["type"], ActivityCategory> = {
  SPORTS: "sports",
  FUN: "fun",
  INTELLECTUAL: "intellectual",
};

export default function SubcategoryField({
  category,
  value,
  error,
  onChange,
}: Props) {
  const [options, setOptions] = useState<OptionsState>({
    sports: [],
    fun: [],
    intellectual: [],
  });

  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const { setAuth } = useAuthStore();

  // فقط یک بار روی mount دیتا رو از بک‌اند بگیر
  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        setIsLoading(true);
        setFetchError(null);

        setAuth("***REMOVED-JWT***");

        const res = await apiFetch("/activities/get-all-activities");
        const json = await res.json();

        if (cancelled) return;

        const list: ActivityTemplate[] = json?.data ?? [];

        const grouped: OptionsState = {
          sports: [],
          fun: [],
          intellectual: [],
        };

        list.forEach((item) => {
          const cat = TYPE_MAP[item.type];
          if (!cat) return;

          // اگر نمی‌خوای تکراری باشه:
          if (!grouped[cat].includes(item.name)) {
            grouped[cat].push(item.name);
          }
        });

        setOptions(grouped);
      } catch (err) {
        console.error("Error fetching activities:", err);
        if (!cancelled) {
          setFetchError("خطا در دریافت لیست فعالیت‌ها");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [setAuth]);

  const items = category ? options[category] : [];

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
            یکی از گزینه‌های پیشنهادی را انتخاب کن یا فعالیت دلخواهت را بنویس.
          </p>

          {isLoading && (
            <p className="text-[11px] text-gray-400 mb-1">
              در حال گرفتن لیست فعالیت‌ها…
            </p>
          )}

          {fetchError && (
            <p className="text-[11px] text-red-500 mb-1">{fetchError}</p>
          )}

          <div className="flex flex-wrap gap-2 mb-3 max-h-24 overflow-y-auto">
            {items.map((item) => {
              const selected = value === item;
              return (
                <Chip
                  key={item}
                  onClick={() => onChange(item)}
                  variant={selected ? "solid" : "bordered"}
                  color={selected ? "success" : "default"}
                  className="cursor-pointer text-xs px-3 py-1"
                >
                  {item}
                </Chip>
              );
            })}
          </div>

          <Input
            value={value}
            placeholder="یا فعالیت موردنظرت را اینجا بنویس"
            onChange={(e) => onChange(e.target.value)}
            radius="lg"
            classNames={{
              inputWrapper:
                "bg-white border border-gray-200 hover:border-gray-300 data-[focus-visible=true]:border-[#17C964]",
              input: "text-right text-sm",
            }}
          />
        </>
      )}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </section>
  );
}
