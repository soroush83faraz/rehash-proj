"use client";

import React, { useState } from "react";
import AppSidebar, { SidebarItem } from "../../../components/ui/drawer/SideBar";
import { useRouter } from "next/navigation";

export default function Page() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  const items: SidebarItem[] = [
    {
      label: "پروفایل کاربری",
      description: "مشاهده و ویرایش اطلاعات",
      icon: <span className="text-lg">👤</span>, // پروفایل
      onClick: () => {
        console.log("گرفتیم رفتیم پروفایل");
      },
    },
    {
      label: "فعالیت‌ها",
      description: "لیست فعالیت‌های من",
      icon: <span className="text-lg">📋</span>, // لیست / فعالیت
      onClick: () => {
        router.push("/SideBar/MyActivities");
        console.log("رفتیم صفحه فعالیت‌ها");
      },
    },
    {
      label: "تنظیمات",
      icon: <span className="text-lg">⚙️</span>, // تنظیمات
      onClick: () => {
        console.log("صفحه تنظیمات");
      },
    },
    {
      label: "خروج از حساب",
      tone: "danger",
      icon: <span className="text-lg">🚪</span>, // خروج
      onClick: () => {
        console.log("خروج کاربر");
      },
    },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <button
        onClick={() => setSidebarOpen(true)}
        className="px-4 py-2 rounded-2xl bg-black text-white text-sm"
      >
        باز کردن سایدبار
      </button>

      <AppSidebar
        isOpen={sidebarOpen}
        onOpenChange={setSidebarOpen}
        title="منوی هورا"
        items={items}
        closeLabel="بستن"
      />
    </div>
  );
}
