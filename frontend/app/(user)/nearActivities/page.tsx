"use client";

import React from "react";
import {
  Spacer,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  Button,
} from "@heroui/react";

import NearActivitiesList from "./components/NearActivitiesList";
import { Activity } from "../../../components/ui/cards/RehashEventCard";
import BottomSheet from "@/components/ui/drawer/RehashBottomSheetScrollable";

// داده‌های نمونه
const NEARBY_ACTIVITIES: Activity[] = [
  {
    id: "1",
    name: "فوتبال پنج‌شنبه شب",
    category: "sports",
    subcategory: "فوتبال",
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
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۹:۰۰",
    capacity: 6,
    memberCount: 4,
    lat: 35.722,
    lng: 51.4382,
    isMember: false,
  },
  {
    id: "6",
    name: "بسکتبال ۳×۳ محلی",
    category: "sports",
    subcategory: "بسکتبال",
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۹:۰۰",
    capacity: 6,
    memberCount: 4,
    lat: 35.722,
    lng: 51.4382,
    isMember: false,
  },
  {
    id: "5",
    name: "بسکتبال ۳×۳ محلی",
    category: "sports",
    subcategory: "بسکتبال",
    startTime: "۱۴۰۳/۰۹/۱۵ - ۱۹:۰۰",
    capacity: 6,
    memberCount: 4,
    lat: 35.722,
    lng: 51.4382,
    isMember: false,
  },
];
export default function NearActivitiesPage() {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div dir="rtl" className="min-h-screen flex flex-col">

      {/* ---- A button (or icon) to open the drawer ---- */}
      <div className="p-4">
        <Button
          color="primary"
          radius="full"
          className="px-6"
          onPress={() => setIsOpen(true)}
        >
          نمایش فعالیت‌ها
        </Button>
      </div>

      {/* ---- DRAWER ---- */}
      <BottomSheet isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <div className="px-4">
          <header className="text-center mb-2">
            <h1 className="text-2xl font-bold text-[#071D1D]">
              فعالیت‌های نزدیک من
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              این‌ها نمونه فعالیت‌هایی هستن که می‌تونی نزدیک خودت پیدا کنی.
            </p>
          </header>

          <Spacer y={2} />
          <NearActivitiesList activities={NEARBY_ACTIVITIES} />
        </div>
      </BottomSheet>

    </div>
  );
}
