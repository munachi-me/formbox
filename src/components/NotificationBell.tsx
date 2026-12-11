"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CheckCheck, Gauge, Inbox, MessageSquare, ShieldCheck } from "lucide-react";
import { timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  type: "response" | "usage" | "security";
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

const ICONS = {
  response: MessageSquare,
  usage: Gauge,
  security: ShieldCheck,
};

export function NotificationBell() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setItems(data.notifications ?? []);
      setUnread(data.unread ?? 0);
    } catch {
      /* notifications are non-critical */
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(timer);
  }, [load, path]);

  const markAll = async () => {
    setUnread(0);
    setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
    await fetch("/api/notifications", { method: "PATCH" }).catch(() => {});
  };

  const openItem = async (item: Item) => {
    setOpen(false);
    if (!item.readAt) {
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry));
      setUnread((value) => Math.max(0, value - 1));
      await fetch(`/api/notifications/${item.id}`, { method: "PATCH" }).catch(() => {});
    }
    if (item.href) router.push(item.href);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-brand px-0.5 text-[8px] font-semibold leading-none text-brand-contrast">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-label="Close notifications" />
          <div className="absolute right-0 top-full z-50 mt-1.5 w-[min(92vw,360px)] overflow-hidden rounded-xl border border-line bg-elevated shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
              <div>
                <p className="text-[12.5px] font-semibold text-ink">Notifications</p>
                <p className="text-[10.5px] text-faint">{unread ? `${unread} unread` : "You are all caught up"}</p>
              </div>
              {unread > 0 && (
                <button onClick={markAll} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-brand-strong hover:bg-subtle dark:text-brand">
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              )}
            </div>
            {items.length ? (
              <div className="max-h-[360px] overflow-y-auto">
                {items.map((item) => {
                  const Icon = ICONS[item.type];
                  return (
                    <button
                      key={item.id}
                      onClick={() => void openItem(item)}
                      className={cn(
                        "flex w-full items-start gap-2.5 border-b border-line/70 px-3.5 py-3 text-left transition-colors last:border-0 hover:bg-subtle/60",
                        !item.readAt && "bg-brand-soft/25"
                      )}
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start gap-2">
                          <span className="line-clamp-2 flex-1 text-[11.5px] font-medium leading-4 text-ink">{item.title}</span>
                          {!item.readAt && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[10.5px] leading-4 text-muted">{item.body}</span>
                        <span className="mt-1 block text-[9.5px] text-faint">{timeAgo(item.createdAt)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-faint"><Inbox className="h-4 w-4" /></span>
                <p className="mt-2 text-[11.5px] font-medium text-ink">No notifications yet</p>
                <p className="mt-0.5 text-[10.5px] text-muted">Responses, usage warnings, and security alerts appear here.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
