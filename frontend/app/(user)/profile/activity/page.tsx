"use client";

import { useState } from "react";
import { showRehashToast } from "@/components/ui/feedback/rehashToast";
import { ACTIVITIES, CATEGORIES } from "./activitymodel";
import ActivityCard from "./components/activitycard";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackLink from "@/components/ui/navigation/RehashBackLink";

// =======================
// Main page component
// =======================

export default function ActivitiesPage() {
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(
    new Set()
  );
  const [isLoading, setIsLoading] = useState(false);

  // Filter activities by category
  const getActivitiesByCategory = (category: string) =>
    ACTIVITIES.filter((activity) => activity.category === category);

  // Toggle selection of an activity
  const toggleActivity = (activityId: string) => {
    setSelectedActivities((prev) => {
      const next = new Set(prev);
      if (next.has(activityId)) next.delete(activityId);
      else next.add(activityId);
      return next;
    });
  };

  // Submit handler (could call an API here)
  const handleSubmit = async () => {
    setIsLoading(true);

    try {
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          if (Math.random() > 0.1) {
            resolve("success");
          } else {
            reject(
              new Error("خطا در ذخیره فعالیت‌ها. لطفاً دوباره تلاش کن")
            );
          }
        }, 1500);
      });

      showRehashToast({
        message: "فعالیت‌ها ذخیره شد",
        type: "success",
      });

      setTimeout(() => {
        window.location.href = "/main-map";
      }, 2000);
    } catch (error: any) {
      showRehashToast({
        message: "خطا در ارسال",
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col" dir="rtl">
      {/* Background decoration (could be its own component) */}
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
        {/* Back button + header (could be its own Header component) */}
        <div className="px-6 pt-6">
        <RehashBackLink href="/profile/first-login" />


          <h1
            className="m-0 mb-2 text-right"
            style={{
              fontSize: "1.75rem",
              fontWeight: 700,
              lineHeight: "1.25",
            }}
          >
            فعالیت‌های مورد علاقه‌ات را انتخاب کن
          </h1>
          <p
            className="m-0 text-right"
            style={{
              fontSize: "0.938rem",
              opacity: 0.6,
            }}
          >
            می‌توانی از هر دسته چند تا انتخاب کنی
          </p>
        </div>

        {/* Activities by category */}
        <div className="px-6 pt-4">
          {CATEGORIES.map((category) => (
            <div key={category} className="mb-8">
              <h2
                className="m-0 mb-4 text-right"
                style={{
                  fontFamily: "'Vazirmatn', sans-serif",
                  fontSize: "1.125rem",
                  fontWeight: 700,
                  color: "#071D1D",
                }}
              >
                {category}
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {getActivitiesByCategory(category).map((activity) => (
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
          ))}
        </div>
      </div>
    {selectedActivities.size > 0 && (
      <div
        className="fixed bottom-0 left-0 right-0 z-20 flex justify-center"
        style={{
          animation: "slideUpButton 0.3s ease-out",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <div
          className="w-full max-w-[390px] px-6 py-6"
          style={{
            background:
              "linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.95) 15%, rgba(255, 255, 255, 1) 30%)",
          }}
        >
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
            className="rounded-2xl font-semibold text-[1.125rem] shadow-[0_4px_14px_rgba(64,207,17,0.25)]"
          />
        </div>
      </div>
    )}

    </div>
  );
}
