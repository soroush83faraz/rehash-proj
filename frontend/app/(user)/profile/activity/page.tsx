// app/profile/activity/page.tsx   (or wherever this ActivitiesPage lives)
"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import ActivityCard from "./components/activitycard";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

type ActivityCategory = "SPORTS" | "FUN" | "INTELLECTUAL";

type BackendActivityItem = {
  id: string;
  name: string;
  showcaseImageUrl?: string;
};

type ActivitiesApiResponse = {
  message: string;
  data: Partial<Record<ActivityCategory, BackendActivityItem[]>>;
};

// ✅ what ActivityCard needs
type ActivityForCard = BackendActivityItem & {
  category: ActivityCategory;
};

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  SPORTS: "ورزشی",
  FUN: "تفریحی",
  INTELLECTUAL: "فکری / آموزشی",
};

async function safeText(res: Response) {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

export default function ActivitiesPage() {
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(
    new Set()
  );
  const [isLoading, setIsLoading] = useState(false);

  const [activitiesByCategory, setActivitiesByCategory] = useState<
    Partial<Record<ActivityCategory, BackendActivityItem[]>>
  >({});

  const [isLoadingActivities, setIsLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchActivities = async () => {
      try {
        setIsLoadingActivities(true);
        setActivitiesError(null);

        const res = await apiFetch("/activities", { method: "GET" });
        const text = await safeText(res);

        if (!res.ok) {
          console.error("GET /activities failed:", res.status, text);
          if (!cancelled) setActivitiesError("خطا در دریافت لیست فعالیت‌ها");
          return;
        }

        const json: ActivitiesApiResponse = JSON.parse(text);
        if (!cancelled) setActivitiesByCategory(json.data ?? {});
      } catch (e) {
        console.error("GET /activities threw:", e);
        if (!cancelled) setActivitiesError("خطا در ارتباط با سرور");
      } finally {
        if (!cancelled) setIsLoadingActivities(false);
      }
    };

    fetchActivities();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const all: ActivityCategory[] = ["SPORTS", "FUN", "INTELLECTUAL"];
    return all.filter((c) => (activitiesByCategory[c]?.length ?? 0) > 0);
  }, [activitiesByCategory]);

  const getActivitiesByCategory = (
    category: ActivityCategory
  ): ActivityForCard[] => {
    const list = activitiesByCategory[category] ?? [];
    return list.map((a) => ({
      id: a.id,
      name: a.name,
      showcaseImageUrl: a.showcaseImageUrl,
      category,
    }));
  };

  const toggleActivity = (activityId: string) => {
    setSelectedActivities((prev) => {
      const next = new Set(prev);
      if (next.has(activityId)) next.delete(activityId);
      else next.add(activityId);
      return next;
    });
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const activityIds = Array.from(selectedActivities);

      // ✅ Use the SAME endpoint as profile edit: PATCH /profile
      // Backend example expects: { activityIds: [...] }
      const res = await apiFetch("/profile", {
        method: "PATCH",
        body: JSON.stringify({ activityIds }),
      });

      const text = await safeText(res);

      if (!res.ok) {
        console.error("PATCH /profile (activities) failed:", res.status, text);

        // try to surface backend message if it is JSON
        try {
          const parsed = JSON.parse(text);
          const backendMsg =
            parsed?.message || parsed?.error || "خطا در ذخیره فعالیت‌ها";
          throw new Error(backendMsg);
        } catch {
          throw new Error("خطا در ذخیره فعالیت‌ها. لطفاً دوباره تلاش کن");
        }
      }

      showRehashToast({ message: "فعالیت‌ها ذخیره شد", type: "success" });

      setTimeout(() => {
        window.location.href = "/profile";
      }, 800);
    } catch (error: any) {
      showRehashToast({
        message: error?.message || "خطا در ارسال",
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col" dir="rtl">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-32 -right-32 rounded-full"
          style={{
            width: "400px",
            height: "400px",
            background:
              "radial-gradient(circle, rgba(65, 223, 229, 0.03) 0%, rgba(65, 223, 229, 0) 70%)",
          }}
        />
        <div
          className="absolute -bottom-40 -left-40 rounded-full"
          style={{
            width: "500px",
            height: "500px",
            background:
              "radial-gradient(circle, rgba(64, 207, 17, 0.025) 0%, rgba(64, 207, 17, 0) 70%)",
          }}
        />
      </div>

      <div className="relative z-10 flex w-full max-w-[390px] flex-col mx-auto pb-32">
        <div className="px-6 pt-6">
          <RehashBackLink href="/profile" />

          <h1
            className="m-0 mb-2 text-right"
            style={{ fontSize: "1.75rem", fontWeight: 700 }}
          >
            فعالیت‌های مورد علاقه‌ات را انتخاب کن
          </h1>
          <p
            className="m-0 text-right"
            style={{ fontSize: "0.938rem", opacity: 0.6 }}
          >
            می‌توانی از هر دسته چند تا انتخاب کنی
          </p>
        </div>

        <div className="px-6 pt-4">
          {isLoadingActivities && (
            <p className="text-sm text-gray-500">در حال دریافت فعالیت‌ها…</p>
          )}

          {activitiesError && (
            <p className="text-sm text-red-500">{activitiesError}</p>
          )}

          {!isLoadingActivities &&
            !activitiesError &&
            categories.length === 0 && (
              <p className="text-sm text-gray-500">
                فعلاً فعالیتی برای نمایش وجود ندارد.
              </p>
            )}

          {categories.map((cat) => {
            const title = CATEGORY_LABEL[cat];
            const items = getActivitiesByCategory(cat);

            return (
              <div key={cat} className="mb-8">
                <h2
                  className="m-0 mb-4 text-right"
                  style={{
                    fontFamily: "'Vazirmatn', sans-serif",
                    fontSize: "1.125rem",
                    fontWeight: 700,
                    color: "#071D1D",
                  }}
                >
                  {title}
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {items.map((activity) => (
                    <ActivityCard
                      key={activity.id}
                      activity={activity}
                      isSelected={selectedActivities.has(activity.id)}
                      isLoading={isLoading}
                      onToggle={() => toggleActivity(activity.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedActivities.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center">
          <div className="w-full max-w-[390px] px-6 py-6">
            <RehashButton
              onPress={handleSubmit}
              isLoading={isLoading}
              isDisabled={false}
              text={
                isLoading
                  ? "در حال ذخیره..."
                  : ` تایید    ${selectedActivities.size}`
              }
              customColor="green"
              customSize="medium"
              isFullWidth
              className="rounded-2xl font-semibold text-[1.125rem]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
