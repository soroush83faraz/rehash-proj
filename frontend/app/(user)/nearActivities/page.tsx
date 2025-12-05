"use client";

import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Chip,
  Avatar,
  ScrollShadow,
  Divider,
  Spacer,
} from "@heroui/react";

// =======================
// Types
// =======================

type ActivityCategory = "sports" | "fun" | "intellectual";

interface Activity {
  id: string;
  name: string;
  category: ActivityCategory;
  subcategory: string;
  description: string;
  startTime: string;
  capacity: number;
  memberCount: number;
  lat: number;
  lng: number;
  isMember: boolean;
}

// =======================
// Mock data (نمونه داده)
// =======================

const NEARBY_ACTIVITIES: Activity[] = [
  {
    id: "1",
    name: "فوتبال پنج‌شنبه شب",
    category: "sports",
    subcategory: "فوتبال",
    description: "بازی دوستانه فوتبال پنج نفره در پارک لاله. همه سطوح مهارتی خوش‌آمدید!",
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۷:۰۰",
    capacity: 10,
    memberCount: 7,
    lat: 35.6892,
    lng: 51.389,
    isMember: false,
  },
  {
    id: "2",
    name: "کافه و کتاب",
    category: "intellectual",
    subcategory: "کتاب‌خوانی",
    description:
      "جلسه‌ی دوستانه کتاب‌خوانی؛ این هفته درباره «سووشون» گپ می‌زنیم.",
    startTime: "۱۴۰۳/۰۹/۱۶ - ۱۸:۳۰",
    capacity: 8,
    memberCount: 5,
    lat: 35.7,
    lng: 51.4,
    isMember: true,
  },
  {
    id: "3",
    name: "پیاده‌روی در دربند",
    category: "fun",
    subcategory: "پیاده‌روی",
    description:
      "پیاده‌روی صبحگاهی، مسیر آسان و مناسب برای همه؛ بعدش صبحانه‌ی جمعی.",
    startTime: "۱۴۰۳/۰۹/۱۷ - ۰۷:۰۰",
    capacity: 15,
    memberCount: 12,
    lat: 35.7897,
    lng: 51.428,
    isMember: false,
  },
  {
    id: "4",
    name: "بسکتبال ۳×۳ محلی",
    category: "sports",
    subcategory: "بسکتبال",
    description: "بازی سه‌نفره بسکتبال؛ سطح نیمه‌حرفه‌ای، ولی دوستانه و فان.",
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۹:۰۰",
    capacity: 6,
    memberCount: 4,
    lat: 35.722,
    lng: 51.4382,
    isMember: false,
  },
];

// =======================
// Helper ها
// =======================

const getCategoryEmoji = (category: ActivityCategory) => {
  switch (category) {
    case "sports":
      return "💪";
    case "fun":
      return "🎉";
    case "intellectual":
      return "📚";
    default:
      return "📌";
  }
};

const getCategoryLabel = (category: ActivityCategory) => {
  switch (category) {
    case "sports":
      return "ورزشی";
    case "fun":
      return "خوش‌گذرونی";
    case "intellectual":
      return "فکری";
  }
};

// =======================
// MAIN COMPONENT
// =======================

export default function NearActivitiesPage() {
  const activities = NEARBY_ACTIVITIES;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-white flex flex-col items-stretch px-4 py-5"
    >
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-[#071D1D]">
          فعالیت‌های نزدیک من
        </h1>
        <p className="text-xs text-gray-500">
          این‌ها نمونه فعالیت‌هایی هستن که می‌تونی نزدیک خودت پیدا کنی. در نسخه‌ی
          واقعی بر اساس موقعیت مکانی‌ات پر می‌شه.
        </p>
      </header>

      <Spacer y={4} />

      {activities.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
          <div className="text-5xl opacity-30">📍</div>
          <p className="text-gray-600 text-sm">
            فعالیـتی در نزدیکی شما پیدا نشد.
          </p>
        </div>
      ) : (
        <ScrollShadow className="flex-1 space-y-3 pb-4">
          {activities.map((activity) => (
            <Card
              key={activity.id}
              shadow="sm"
              radius="lg"
              className="w-full text-right"
              isPressable
              onPress={() => {
                // اینجا بعداً می‌تونی روتینگ / مودال جزئیات اضافه کنی
                console.log("selected activity:", activity.id);
              }}
            >
              <CardHeader className="pb-1 flex items-start gap-3">
                <Avatar
                  radius="full"
                  className="border-2 border-[#40CF11]"
                  icon={
                    <span className="text-lg">
                      {getCategoryEmoji(activity.category)}
                    </span>
                  }
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-[#071D1D] text-sm truncate">
                      {activity.name}
                    </h2>
                    <span className="text-[11px] text-gray-400 whitespace-nowrap">
                      {activity.isMember ? "عضویتی" : "آزاد"}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-gray-600">
                    <Chip
                      size="sm"
                      radius="full"
                      className="bg-[#40CF11]/10 text-[#2F7021] border-none"
                    >
                      {getCategoryLabel(activity.category)}
                    </Chip>

                    <span className="flex items-center gap-1">
                      <span>⏰</span>
                      <span>{activity.startTime}</span>
                    </span>

                    <span className="flex items-center gap-1">
                      <span>👥</span>
                      <span>
                        {activity.memberCount}/{activity.capacity} نفر
                      </span>
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardBody className="pt-1">
                <p className="text-[11px] text-gray-600 leading-relaxed line-clamp-2">
                  {activity.description}
                </p>
              </CardBody>
            </Card>
          ))}

          <Divider className="mt-4" />

          <p className="text-[10px] text-center text-gray-400 pb-2">
            در آینده می‌تونی این لیست رو بر اساس فاصله، زمان و نوع فعالیت فیلتر کنی.
          </p>
        </ScrollShadow>
      )}
    </div>
  );
}
