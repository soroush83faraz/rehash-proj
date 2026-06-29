"use client";

import React, { useState } from "react";
import AppSidebar, { SidebarItem } from "../../../components/ui/drawer/SideBar";
import { useRouter } from "next/navigation";
import { User, ListChecks, Settings, LogOut, Menu } from "lucide-react";

export default function Page() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  const items: SidebarItem[] = [
    {
      label: "پروفایل کاربری",
      description: "مشاهده و ویرایش اطلاعات",
      icon: <User className="w-5 h-5" />, // پروفایل
      onClick: () => {
        console.log("گرفتیم رفتیم پروفایل");
      },
    },
    {
      label: "فعالیت‌ها",
      description: "لیست فعالیت‌های من",
      icon: <ListChecks className="w-5 h-5" />, // لیست / فعالیت
      onClick: () => {
        router.push("/SideBar/MyActivities");
        console.log("رفتیم صفحه فعالیت‌ها");
      },
    },
    {
      label: "تنظیمات",
      icon: <Settings className="w-5 h-5" />, // تنظیمات
      onClick: () => {
        console.log("صفحه تنظیمات");
      },
    },
    {
      label: "خروج از حساب",
      tone: "danger",
      icon: <LogOut className="w-5 h-5" />, // خروج
      onClick: () => {
        console.log("خروج کاربر");
      },
    },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-4">
      <button
        onClick={() => setSidebarOpen(true)}
        className="inline-flex items-center gap-2 min-h-11 px-5 py-3 rounded-2xl bg-accent text-on-accent text-sm font-semibold shadow-[0_4px_14px_rgba(255,195,0,0.45)] hover:brightness-105 active:scale-95 transition"
      >
        <Menu className="w-5 h-5" />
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
