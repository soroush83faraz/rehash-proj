import {
  Map,
  CalendarCheck,
  User,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** active when the path equals href (true) or starts with it (false) */
  exact?: boolean;
};

/** Primary destinations, RTL order is handled by layout direction. */
export const NAV_ITEMS: NavItem[] = [
  { key: "map", label: "نقشه", href: "/", icon: Map, exact: true },
  { key: "activities", label: "فعالیت‌های من", href: "/my-activities", icon: CalendarCheck },
  { key: "profile", label: "پروفایل", href: "/profile", icon: User },
];

/** Center raised action. */
export const CREATE_ACTION = {
  key: "create",
  label: "ساخت",
  href: "/AddEvent",
  icon: Plus,
};

/** Trailing (RTL: leftmost) destination — the settings page. */
export const SETTINGS_ITEM: NavItem = {
  key: "settings",
  label: "تنظیمات",
  href: "/settings",
  icon: Settings,
};

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Pre-login / onboarding routes + focused full-screen task flows hide the nav. */
export const CHROME_HIDDEN_PREFIXES = [
  "/welcome",
  "/login",
  "/signup",
  "/forgetpassword",
  "/profile/first-login",
  // full-screen map picker: its own confirm bar owns the bottom edge
  "/AddEvent/location-picker",
];

export function shouldHideChrome(pathname: string): boolean {
  return CHROME_HIDDEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
}
