"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CreditCard, KeyRound, LayoutDashboard, Palette, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard/settings", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/settings/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/settings/security", label: "Security", icon: KeyRound },
  { href: "/dashboard/settings/preferences", label: "Preferences", icon: Palette },
  { href: "/dashboard/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/settings/plan", label: "Plan & usage", icon: CreditCard },
];

function active(path: string, href: string) {
  return href === "/dashboard/settings" ? path === href : path.startsWith(href);
}

export function SettingsNav() {
  const path = usePathname();
  return (
    <>
      <nav aria-label="Settings sections" className="hidden lg:block">
        <p className="mb-2 px-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">Account settings</p>
        <div className="space-y-0.5">
          {ITEMS.map((item) => {
            const selected = active(path, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium transition-colors",
                  selected ? "bg-subtle text-ink" : "text-muted hover:bg-subtle/60 hover:text-ink"
                )}
              >
                <item.icon className={cn("h-3.5 w-3.5 shrink-0", selected ? "text-brand" : "text-faint group-hover:text-muted")} />
                {item.label}
                {selected && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />}
              </Link>
            );
          })}
        </div>
      </nav>

      <nav aria-label="Settings sections" className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:hidden">
        {ITEMS.map((item) => {
          const selected = active(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                selected
                  ? "border-brand/30 bg-brand-soft text-brand-strong"
                  : "border-line bg-surface text-muted hover:bg-subtle"
              )}
            >
              <item.icon className="h-3 w-3" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
