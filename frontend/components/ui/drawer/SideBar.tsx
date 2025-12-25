"use client";

import React from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
} from "@heroui/react";

export type SidebarItemTone = "default" | "danger";

export interface SidebarItem {
  id?: string;
  label: string;
  description?: string;
  icon?: React.ReactNode; // می‌تونی بعداً آیکون بدی؛ اگر ندی، "ایکون" نشون می‌دیم
  tone?: SidebarItemTone; // برای آیتم‌های مهم مثل خروج = "danger"
  onClick?: () => void;
}

interface AppSidebarProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;

  title?: string;
  items: SidebarItem[];

  /** متن کنار دکمه بستن بالا (optional) */
  closeLabel?: string;

  /** اگر true باشه، در Footer جدا چیزی نشون نمی‌دیم و فقط از items استفاده می‌کنیم */
  hideFooter?: boolean;
}

/**
 * یک سایدبار قابل استفاده مجدد بر پایه HeroUI Drawer
 * فقط از بیرون isOpen, onOpenChange, title, items را به آن بده.
 */
const AppSidebar: React.FC<AppSidebarProps> = ({
  isOpen,
  onOpenChange,
  title = "منو",
  items,
  closeLabel = "بستن",
  hideFooter = false,
}) => {
  // آیتم‌هایی که danger هستند را می‌بریم Footer
  const normalItems = items.filter((i) => i.tone !== "danger");
  const dangerItems = items.filter((i) => i.tone === "danger");

  const handleItemClick = (item: SidebarItem) => {
    if (item.onClick) item.onClick();
    onOpenChange(false);
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="right"
      size="xs"
      backdrop="opaque"
      classNames={{
        base:
          "bg-white w-65 rounded-l-3xl shadow-2xl transition-all duration-600 ease-[cubic-bezier(0.19,1,0.22,1)]",
      }}
    >
      <DrawerContent>
        {/* Header */}
        <DrawerHeader className="px-6 pt-6 pb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#071D1D]">{title}</h2>
        </DrawerHeader>

        {/* Body: normal items */}
        <DrawerBody className="px-6 pb-4">
          <div className="space-y-2">
            {normalItems.map((item) => (
              <button
                key={item.id ?? item.label}
                onClick={() => handleItemClick(item)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-50 transition-colors text-right"
              >
                <div className="text-xs text-gray-400 min-w-[32px] text-center">
                  {/* اگر آیکون دادی، همونو نشون می‌دیم؛ وگرنه placeholder */}
                  {item.icon ?? "ایکون"}
                </div>
                <div className="flex flex-col items-start gap-0.5">
                  <span className="text-gray-700 text-sm">{item.label}</span>
                  {item.description && (
                    <span className="text-[11px] text-gray-400">
                      {item.description}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </DrawerBody>

        {/* Footer: آیتم‌های danger (مثلاً خروج) */}
        {!hideFooter && dangerItems.length > 0 && (
          <DrawerFooter className="px-6 pb-6 pt-3">
            <div className="space-y-2 w-full">
              {dangerItems.map((item) => (
                <button
                  key={item.id ?? item.label}
                  onClick={() => handleItemClick(item)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-50 transition-colors text-right text-red-500"
                >
                  <span className="text-xs text-red-400 min-w-[32px] text-center">
                    {item.icon ?? "ایکون"}
                  </span>
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="text-sm">{item.label}</span>
                    {item.description && (
                      <span className="text-[11px] text-red-400/90">
                        {item.description}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
};

export default AppSidebar;
