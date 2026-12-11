"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Gauge, MessageSquare, ShieldCheck } from "lucide-react";
import { Button, Panel, Switch } from "@/components/ui";
import { useToast } from "@/components/Toast";

type Values = {
  notifyResponses: boolean;
  notifyUsage: boolean;
  notifySecurity: boolean;
};

const ITEMS = [
  {
    key: "notifyResponses" as const,
    icon: MessageSquare,
    label: "New form responses",
    description: "Notify me when someone submits a response to one of my forms.",
  },
  {
    key: "notifyUsage" as const,
    icon: Gauge,
    label: "Usage warnings",
    description: "Notify me when monthly or stored responses approach a plan limit.",
  },
  {
    key: "notifySecurity" as const,
    icon: ShieldCheck,
    label: "Account and security alerts",
    description: "Notify me when my password changes or a session is signed out.",
  },
];

export function NotificationSettings({ initial }: { initial: Values }) {
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not save notification preferences.");
      toast("Notification preferences saved.");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save notification preferences.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Panel title="In-app notifications" description="These preferences control the notification bell in your dashboard header.">
        <div className="divide-y divide-line">
          {ITEMS.map((item) => (
            <div key={item.key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-muted">
                <item.icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <Switch
                  checked={values[item.key]}
                  onChange={(checked) => setValues((current) => ({ ...current, [item.key]: checked }))}
                  label={item.label}
                  description={item.description}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/40 px-3.5 py-3 text-[11px] leading-5 text-muted">
        <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
        <p>FormBox currently sends in-app notifications only. Email and push delivery are not implemented, so there are no toggles for them.</p>
      </div>

      <Button type="submit" size="sm" loading={busy} disabled={!dirty}>Save notifications</Button>
    </form>
  );
}
