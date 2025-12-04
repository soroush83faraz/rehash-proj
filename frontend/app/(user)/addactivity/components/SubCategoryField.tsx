"use client";

import { useEffect, useState } from "react";
import { Chip, Input } from "@heroui/react";
import { useAuthStore } from "@/store/auth";

import { apiFetch } from "@/lib/api";

// اگه جای دیگه اینو داری، از همونجا import کن
type ActivityCategory = "sports" | "fun" | "intellectual";

const OPTIONS: Record<ActivityCategory, string[]> = {
  sports: [
    "فوتبال",
    "بسکتبال",
    "والیبال",
    "دویدن",
    "یوگا",
    "شنا",
    "بدنسازی",
    "کوهنوردی",
  ],
  fun: ["کافه", "پیاده‌روی", "سینما", "موزه", "اتاق فرار", "بردگیم", "پیک‌نیک"],
  intellectual: [
    "کتاب‌خوانی",
    "شطرنج",
    "بحث علمی",
    "زبان",
    "برنامه‌نویسی",
    "باشگاه مطالعه",
  ],
};

type Props = {
  category: ActivityCategory | "";
  value: string;
  error?: string;
  onChange: (v: string) => void;
};

export default function SubcategoryField({
  category,
  value,
  error,
  onChange,
}: Props) {
  const items = category ? OPTIONS[category] : [];

  const [sport, setSport] = useState<any>(null); // هر وقت خواستی از res پرش کن
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const {setAuth} = useAuthStore();

  useEffect(() => {
    let cancelled = false;

    setAuth("***REMOVED-JWT***");
    async function run() {
      try {
        setIsLoading(true);
        setFetchError(null);
        const res = await apiFetch("/activities/get-all-activities");
        const result = await res.json();
        if (cancelled) return;

        console.log(result);
        // مثال:
        // setSport(res.data ?? null);
      } catch (err) {
        console.error("Error:", err);
        if (!cancelled) {
          setFetchError("خطا در دریافت اطلاعات");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    run();

    // cleanup برای جلوگیری از setState روی کامپوننت unmount شده
    return () => {
      cancelled = true;
    };
  }, []); // فقط یک بار روی mount

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <label className="block text-sm font-medium mb-2">
        نوع فعالیت (جزئی‌تر) <span className="text-red-500">*</span>
      </label>

      {!category ? (
        <p className="text-xs text-gray-500">ابتدا دسته کلی را انتخاب کن.</p>
      ) : (
        <>
          <p className="text-xs text-gray-500 mb-2">
            یکی از گزینه‌ها را انتخاب کن یا خودت بنویس.
          </p>

          {isLoading && (
            <p className="text-[11px] text-gray-400 mb-1">در حال گرفتن اطلاعات…</p>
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
            placeholder="یا بنویس..."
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
