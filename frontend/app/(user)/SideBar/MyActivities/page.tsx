"use client";

import ActivityCard, { Activity } from "@/components/ui/cards/RehashEventCard";
import React from "react";


// ====== Mock data (بعداً از API میاد)
const MY_ACTIVITIES: Activity[] = [
  {
    id: "1",
    name: "فوتبال پنج نفره",
    category: "sports",
    subcategory: "فوتبال",
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰",
    capacity: 10,
    memberCount: 7,
    lat: 0,
    lng: 0,
    isMember: true,
  },
  {
    id: "2",
    name: "کافه و کتاب",
    category: "intellectual",
    subcategory: "کتاب‌خوانی",
    startTime: "۱۴۰۳/۰۹/۱۶ - ۱۸:۳۰",
    capacity: 8,
    memberCount: 5,
    lat: 0,
    lng: 0,
    isMember: true,
  },
  {
    id: "3",
    name: "پیاده‌روی در طبیعت",
    category: "fun",
    subcategory: "پیاده‌روی",
    startTime: "۱۴۰۳/۰۹/۱۷ - ۰۷:۰۰",
    capacity: 15,
    memberCount: 12,
    lat: 0,
    lng: 0,
    isMember: false,
  },
];

export default function MyActivitiesPage() {
  return (
    <div dir="rtl" className="min-h-screen bg-[#F9FAF9] font-vazirmatn">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-4">
        <h1 className="text-lg font-bold text-[#071D1D] text-center">
          فعالیت‌های من
        </h1>
      </div>

      {/* List */}
      <div className="px-3 pt-4 pb-24 space-y-3">
        {MY_ACTIVITIES.map((activity) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            onPress={(a) => {
              console.log("open activity:", a.id);
              // اینجا بعداً می‌تونی بری به جزئیات فعالیت
            }}
          />
        ))}
      </div>
    </div>
  );
}
