"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  CreditCard,
  Files,
  HardDrive,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquare,
  Plug,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/brand";
import { cn } from "@/lib/utils";

const NAV = [
  {
    group: "",
    items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
  },
  {
    group: "People",
    items: [
      { href: "/admin/creators", label: "Creators", icon: Users },
      { href: "/admin/messages", label: "Messages", icon: Inbox },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/admin/forms", label: "Forms", icon: Files },
      { href: "/admin/responses", label: "Responses", icon: MessageSquare },
      { href: "/admin/templates", label: "Templates", icon: LayoutTemplate },
    ],
  },
  {
    group: "Platform",
    items: [
      { href: "/admin/plans", label: "Plans", icon: CreditCard },
      { href: "/admin/storage", label: "Storage", icon: HardDrive },
      { href: "/admin/activity", label: "Activity logs", icon: Activity },
      { href: "/admin/integrations", label: "Integrations", icon: Plug },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

function isActive(path: string, href: string) {
  return href === "/admin" ? path === href : path.startsWith(href);
}

export function AdminShell({
  children,
  identity,
}: {
  children: React.ReactNode;
  identity: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const current =
    NAV.flatMap((group) => group.items).find((item) => isActive(path, item.href))?.label ??
    (path.includes("/creators/")
      ? "Creator"
      : path.includes("/forms/")
        ? "Form"
        : path.includes("/responses/")
          ? "Response"
          : "Details");

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <Link href="/admin" className="flex items-center gap-2.5">
          <BrandMark className="h-7 w-7 rounded-lg bg-[#3ad4a7] text-[#04140f]" />
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-white">FormBox</span>
          <span className="rounded border border-white/15 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-white/50">
            Admin
          </span>
        </Link>
        <button onClick={() => setOpen(false)} className="text-white/60 md:hidden" aria-label="Close navigation">
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4" aria-label="Admin">
        {NAV.map((group, gi) => (
          <div key={group.group || gi} className={cn(gi > 0 && "mt-5")}>
            {group.group && (
              <p className="mb-1.5 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30">
                {group.group}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(path, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium transition-colors",
                      active
                        ? "bg-white/[0.08] text-white"
                        : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                    )}
                  >
                    {active && (
                      <span className="absolute -left-2.5 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-[#3ad4a7]" />
                    )}
                    <item.icon className={cn("h-3.5 w-3.5", active ? "text-[#3ad4a7]" : "text-white/40")} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-white/[0.04] px-2.5 py-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3ad4a7]" />
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.12em] text-white/35">Signed in as</p>
            <p className="truncate text-[11.5px] font-medium text-white">{identity}</p>
          </div>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] text-white/50 transition-colors hover:bg-white/[0.05] hover:text-white"
        >
          <ArrowUpRight className="h-3.5 w-3.5" /> View site
        </Link>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] text-white/50 transition-colors hover:bg-white/[0.05] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[220px] flex-col bg-[#0a100d] md:flex">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="relative h-full w-[248px] bg-[#0a100d] shadow-lg">{sidebar}</aside>
        </div>
      )}

      <div className="md:pl-[220px]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg p-1.5 text-muted hover:bg-subtle md:hidden"
              aria-label="Open admin navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[12px]">
              <span className="hidden text-faint sm:inline">Control center</span>
              <span className="hidden text-line-strong sm:inline">/</span>
              <span className="truncate font-medium text-ink">{current}</span>
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[10.5px] text-muted sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Admin session
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7">{children}</main>
      </div>
    </div>
  );
}
