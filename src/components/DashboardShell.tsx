"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronDown,
  CreditCard,
  Files,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { Logo } from "./brand";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { useToast } from "./Toast";
import { CommandPalette, CommandTrigger } from "./CommandPalette";
import { Avatar, Badge, Button, Progress } from "./ui";
import { cn } from "@/lib/utils";

const NAV = [
  {
    group: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/forms", label: "Forms", icon: Files },
      { href: "/dashboard/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/dashboard/analytics", label: "Analytics", icon: ChartNoAxesCombined },
    ],
  },
  {
    group: "Account",
    items: [
      { href: "/dashboard/settings/plan", label: "Plan & usage", icon: CreditCard },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

type Usage = {
  plan: string;
  limits: { forms: number; monthlyResponses: number };
  usage: { forms: number; monthlyResponses: number };
};

function isActive(path: string, href: string) {
  if (href === "/dashboard") return path === href;
  if (href === "/dashboard/settings") return path === href || (path.startsWith(`${href}/`) && path !== "/dashboard/settings/plan");
  return path.startsWith(href);
}

export function DashboardShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name: string; email: string; avatarUrl?: string | null };
}) {
  const path = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profile, setProfile] = useState(false);
  const [command, setCommand] = useState(false);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch("/api/usage")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setUsage(d))
      .catch(() => {});
  }, [path]);

  useEffect(() => {
    const stored = localStorage.getItem("formbox-sidebar");
    if (stored === "collapsed") setCollapsed(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommand((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      localStorage.setItem("formbox-sidebar", v ? "expanded" : "collapsed");
      return !v;
    });
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const create = async () => {
    setCreating(true);
    try {
      const r = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled form", description: "" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/dashboard/forms/${d.form.id}/builder`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create form", "error");
    } finally {
      setCreating(false);
    }
  };

  const current =
    NAV.flatMap((g) => g.items).find((item) => isActive(path, item.href))?.label ??
    (path.includes("/builder") ? "Builder" : "Details");

  const sidebar = (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-line",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        {collapsed ? (
          <Link href="/dashboard" aria-label="FormBox dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-contrast">
            <span className="text-[13px] font-bold">F</span>
          </Link>
        ) : (
          <Logo href="/dashboard" />
        )}
        <button onClick={() => setMobile(false)} className="rounded p-1 text-muted md:hidden" aria-label="Close navigation">
          <X className="h-4 w-4" />
        </button>
        {!collapsed && (
          <button
            onClick={toggleCollapsed}
            className="hidden rounded-md p-1.5 text-faint transition-colors hover:bg-subtle hover:text-ink md:block"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className={cn("flex-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
        {collapsed ? (
          <button
            onClick={toggleCollapsed}
            className="mb-4 hidden w-full items-center justify-center rounded-lg border border-line py-2 text-faint hover:bg-subtle hover:text-ink md:flex"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : null}

        <Button
          onClick={create}
          loading={creating}
          size={collapsed ? "icon" : "md"}
          className={cn("mb-5 w-full", collapsed && "mx-auto")}
          title="New form"
        >
          <Plus className="h-4 w-4" />
          {!collapsed && "New form"}
        </Button>

        <nav aria-label="Workspace" className="space-y-5">
          {NAV.map((group) => (
            <div key={group.group}>
              {!collapsed && (
                <p className="mb-1.5 px-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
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
                      onClick={() => setMobile(false)}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-lg py-2 text-[12.5px] font-medium transition-colors",
                        collapsed ? "justify-center px-2" : "px-2.5",
                        active
                          ? "bg-subtle text-ink"
                          : "text-muted hover:bg-subtle/60 hover:text-ink"
                      )}
                    >
                      {active && !collapsed && (
                        <span className="absolute -left-3 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-brand" />
                      )}
                      <item.icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-brand" : "text-faint group-hover:text-muted"
                        )}
                      />
                      {!collapsed && item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className={cn("shrink-0 border-t border-line", collapsed ? "p-2" : "p-3")}>
        {!collapsed ? (
          <div className="rounded-xl border border-line bg-canvas/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold capitalize text-ink">
                {usage?.plan ?? "Free"} plan
              </p>
              <Badge tone="brand">Active</Badge>
            </div>
            {usage && (
              <div className="mt-2.5 space-y-2">
                <div>
                  <div className="flex justify-between text-[10px] text-muted">
                    <span>Forms</span>
                    <span className="tabular-nums">
                      {usage.usage.forms}/{usage.limits.forms}
                    </span>
                  </div>
                  <Progress
                    className="mt-1"
                    value={usage.usage.forms / Math.max(1, usage.limits.forms)}
                    tone={usage.usage.forms >= usage.limits.forms ? "danger" : "brand"}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-muted">
                    <span>Responses this month</span>
                    <span className="tabular-nums">
                      {usage.usage.monthlyResponses}/{usage.limits.monthlyResponses}
                    </span>
                  </div>
                  <Progress
                    className="mt-1"
                    value={usage.usage.monthlyResponses / Math.max(1, usage.limits.monthlyResponses)}
                    tone={usage.usage.monthlyResponses >= usage.limits.monthlyResponses ? "danger" : "brand"}
                  />
                </div>
              </div>
            )}
            <Link
              href="/pricing"
              className="mt-3 flex items-center justify-between text-[10.5px] font-medium text-brand-strong hover:underline dark:text-brand"
            >
              Compare plans <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ) : (
          <Link
            href="/pricing"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-faint hover:bg-subtle hover:text-ink"
            title="Plan and usage"
          >
            <CreditCard className="h-4 w-4" />
          </Link>
        )}
        {!collapsed && (
          <Link
            href="/contact"
            className="mt-2 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11.5px] text-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <LifeBuoy className="h-3.5 w-3.5" /> Help & feedback
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-surface transition-[width] duration-200 md:block",
          collapsed ? "w-16" : "w-[232px]"
        )}
      >
        {sidebar}
      </aside>

      {mobile && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/45" onClick={() => setMobile(false)} />
          <aside className="relative h-full w-[264px] border-r border-line bg-surface shadow-lg">{sidebar}</aside>
        </div>
      )}

      <div className={cn("transition-[padding] duration-200", collapsed ? "md:pl-16" : "md:pl-[232px]")}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobile(true)}
              className="rounded-lg p-1.5 text-muted hover:bg-subtle md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[12px]">
              <Link href="/dashboard" className="hidden text-faint transition-colors hover:text-ink sm:inline">
                Workspace
              </Link>
              <span className="hidden text-line-strong sm:inline">/</span>
              <span className="truncate font-medium text-ink">{current}</span>
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <CommandTrigger onClick={() => setCommand(true)} />
            <NotificationBell />
            <ThemeToggle />
            <div className="relative">
              <button
                onClick={() => setProfile(!profile)}
                aria-expanded={profile}
                aria-label="Profile menu"
                className="flex items-center gap-1.5 rounded-lg p-1 transition-colors hover:bg-subtle"
              >
                <Avatar name={user.name} src={user.avatarUrl} />
                <ChevronDown className="hidden h-3 w-3 text-faint sm:block" />
              </button>
              {profile && (
                <>
                  <button className="fixed inset-0 z-40 cursor-default" onClick={() => setProfile(false)} aria-label="Close profile menu" />
                  <div className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-line bg-elevated p-1.5 shadow-lg">
                    <div className="border-b border-line px-2.5 pb-2.5 pt-1.5">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-muted">{user.email}</p>
                      <Badge tone="brand" className="mt-2 capitalize">{usage?.plan ?? "free"} plan</Badge>
                    </div>
                    <div className="pt-1">
                      <Link
                        href="/dashboard/settings"
                        onClick={() => setProfile(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-ink hover:bg-subtle"
                      >
                        <Settings className="h-3.5 w-3.5 text-muted" /> Settings
                      </Link>
                      <Link
                        href="/dashboard/settings/plan"
                        onClick={() => setProfile(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-ink hover:bg-subtle"
                      >
                        <CreditCard className="h-3.5 w-3.5 text-muted" /> Plan & usage
                      </Link>
                      <button
                        onClick={logout}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] text-danger hover:bg-subtle"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Log out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">{children}</main>
      </div>

      <CommandPalette open={command} onClose={() => setCommand(false)} />
    </div>
  );
}
