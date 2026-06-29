"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { NAV_ITEMS, CREATE_ACTION, SETTINGS_ITEM, isActive } from "./navItems";

/**
 * Desktop/tablet primary nav — the responsive twin of BottomTabBar.
 * Docked on the RTL leading edge (right). Shows icon + label, Create on top,
 * Settings pinned to the bottom.
 */
export default function SideRail() {
  const pathname = usePathname() || "/";

  return (
    <aside
      aria-label="ناوبری اصلی"
      className="fixed inset-y-0 right-0 z-40 hidden w-60 flex-col border-s border-line bg-elevated/95 px-3 py-6 backdrop-blur md:flex"
    >
      <Link href="/" className="mb-8 px-3 font-display text-title text-content">
        Rehash
      </Link>

      <Link
        href={CREATE_ACTION.href}
        className="mb-6 flex items-center justify-center gap-2 rounded-[var(--radius-lg)] bg-accent py-3 text-subhead font-semibold text-on-accent shadow-elev-2 transition-transform duration-[var(--dur-fast)] active:scale-[0.98]"
      >
        <CREATE_ACTION.icon size={20} strokeWidth={2.5} />
        ساخت رویداد
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-3 text-subhead transition-colors duration-[var(--dur-fast)]",
                active
                  ? "bg-accent/15 font-semibold text-content ring-1 ring-accent/40"
                  : "text-content-muted hover:bg-content/5 hover:text-content"
              )}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Settings pinned to the bottom */}
      <Link
        href={SETTINGS_ITEM.href}
        aria-current={isActive(pathname, SETTINGS_ITEM) ? "page" : undefined}
        className={clsx(
          "mt-auto flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-3 text-subhead transition-colors duration-[var(--dur-fast)]",
          isActive(pathname, SETTINGS_ITEM)
            ? "bg-accent/15 font-semibold text-content ring-1 ring-accent/40"
            : "text-content-muted hover:bg-content/5 hover:text-content"
        )}
      >
        <SETTINGS_ITEM.icon size={22} strokeWidth={2} />
        {SETTINGS_ITEM.label}
      </Link>
    </aside>
  );
}
