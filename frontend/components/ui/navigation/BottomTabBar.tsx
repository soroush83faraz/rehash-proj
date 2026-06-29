"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { NAV_ITEMS, CREATE_ACTION, SETTINGS_ITEM, isActive } from "./navItems";

/**
 * Persistent mobile primary nav. Hidden on md+ (SideRail takes over) and on
 * chrome-hidden routes. RTL order (right→left): Map · Activities · ＋Create
 * (raised center) · Profile · Settings (leftmost).
 */
export default function BottomTabBar() {
  const pathname = usePathname() || "/";

  return (
    <nav
      aria-label="ناوبری اصلی"
      className={clsx(
        "fixed inset-x-0 bottom-0 z-40 md:hidden",
        "border-t border-line bg-elevated/95 backdrop-blur",
        "pb-[env(safe-area-inset-bottom)] shadow-elev-3"
      )}
    >
      <ul className="grid grid-cols-5 items-end">
        <TabLink item={NAV_ITEMS[0]} active={isActive(pathname, NAV_ITEMS[0])} />
        <TabLink item={NAV_ITEMS[1]} active={isActive(pathname, NAV_ITEMS[1])} />

        {/* Create (raised center) */}
        <li className="flex justify-center">
          <Link
            href={CREATE_ACTION.href}
            aria-label={CREATE_ACTION.label}
            className="-mt-6 flex flex-col items-center gap-1"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-elev-3 ring-4 ring-[var(--bg-elevated)] transition-transform duration-[var(--dur-fast)] active:scale-95">
              <CREATE_ACTION.icon size={26} strokeWidth={2.5} />
            </span>
            <span className="pb-1 text-micro font-semibold text-content-muted">
              {CREATE_ACTION.label}
            </span>
          </Link>
        </li>

        <TabLink item={NAV_ITEMS[2]} active={isActive(pathname, NAV_ITEMS[2])} />

        {/* Settings (leftmost in RTL) */}
        <TabLink item={SETTINGS_ITEM} active={isActive(pathname, SETTINGS_ITEM)} />
      </ul>
    </nav>
  );
}

function TabLink({
  item,
  active,
}: {
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "flex flex-col items-center gap-1 py-2.5 text-micro font-medium transition-colors duration-[var(--dur-fast)]",
          active ? "text-accent" : "text-content-muted hover:text-content"
        )}
      >
        <Icon size={22} strokeWidth={active ? 2.4 : 2} />
        {item.label}
      </Link>
    </li>
  );
}
