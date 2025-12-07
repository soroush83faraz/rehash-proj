"use client";

import React, { useState } from "react";
import AppSidebar, { SidebarItem } from "../../../components/ui/drawer/SideBar";

export default function Page() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const items: SidebarItem[] = [
    {
      label: "پروفایل کاربری",
      description: "مشاهده و ویرایش اطلاعات",
      // icon: <YourIconHere />,  // بعداً هرچی دوست داشتی
      onClick: () => {
        console.log("گرفتیم رفتیم پروفایل");
      },
    },
    {
      label: "فعالیت‌ها",
      description: "لیست فعالیت‌های من",
      onClick: () => {
        console.log("رفتیم صفحه فعالیت‌ها");
      },
    },
    {
      label: "تنظیمات",
      onClick: () => {
        console.log("صفحه تنظیمات");
      },
    },
    {
      label: "خروج از حساب",
      tone: "danger",
      description: "خروج از هورا",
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
