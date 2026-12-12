import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { monthStart, usageFor } from "@/lib/usage";
import { adminData } from "@/lib/admin-data";
import { DashboardTrends } from "@/components/DashboardTrends";
import {
  Badge,
  PageHeader,
  Panel,
  Progress,
  StatCard,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CreditCard,
  Files,
  HardDrive,
  Inbox,
  MessageSquare,
  Users,
} from "lucide-react";

export default async function AdminOverview() {
  const { creators, allForms, allResponses, events } = await adminData();
  const [[messageTotal], [messageNew], usage] = await Promise.all([
    db.select({ n: count() }).from(contactMessages),
    db.select({ n: count() }).from(contactMessages).where(eq(contactMessages.status, "new")),
    Promise.all(creators.map((creator) => usageFor(creator.id))),
  ]);

  const byPlan = (id: string) => creators.filter((m) => m.planId === id).length;
  const active = creators.filter((m) => !m.suspendedAt).length;
  const suspended = creators.length - active;
  const near = usage.filter((entry) =>
    Object.keys(entry.usage).some((key) => {
      const value = entry.usage[key as keyof typeof entry.usage];
      const limit = entry.limits[key as keyof typeof entry.limits];
      return limit > 0 && value / limit >= 0.75;
    })
  );
  const reached = usage.filter((entry) =>
    Object.keys(entry.usage).some((key) => {
      const value = entry.usage[key as keyof typeof entry.usage];
      const limit = entry.limits[key as keyof typeof entry.limits];
      return limit > 0 && value >= limit;
    })
  );

  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const week = new Date(today);
  week.setDate(week.getDate() - 6);
  const storage = allForms.reduce((n, f) => n + (f.coverSize ?? 0), 0);
  const monthResponses = allResponses.filter((r) => r.submittedAt >= monthStart()).length;

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    const key = d.toISOString().slice(0, 10);
    return {
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: allResponses.filter((r) => r.submittedAt.toISOString().slice(0, 10) === key).length,
    };
  });

  const top = allForms
    .map((form) => ({
      form,
      count: allResponses.filter((r) => r.formId === form.id).length,
      owner: creators.find((m) => m.id === form.ownerId),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const plans = [
    { id: "free", label: "Free", count: byPlan("free") },
    { id: "pro", label: "Pro", count: byPlan("pro") },
    { id: "business", label: "Business", count: byPlan("business") },
  ];
  const maxPlan = Math.max(1, ...plans.map((p) => p.count));

  const attention = creators
    .map((creator, i) => ({ creator, usage: usage[i] }))
    .filter(({ usage: u }) =>
      Object.keys(u.usage).some((key) => {
        const value = u.usage[key as keyof typeof u.usage];
        const limit = u.limits[key as keyof typeof u.limits];
        return limit > 0 && value / limit >= 0.75;
      })
    )
    .slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Overview"
        title="Control center"
        description="A live snapshot of platform records. Reload for new activity."
        actions={
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-ink shadow-xs hover:bg-subtle"
          >
            <Activity className="h-3.5 w-3.5" /> Refresh
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard
          label="Creators"
          value={creators.length}
          icon={<Users className="h-3.5 w-3.5" />}
          detail={`${active} active · ${suspended} suspended`}
          tone="brand"
        />
        <StatCard
          label="Forms"
          value={allForms.length}
          icon={<Files className="h-3.5 w-3.5" />}
          detail={`${allForms.filter((f) => f.status === "published").length} published · ${allForms.filter((f) => f.status === "draft").length} drafts`}
        />
        <StatCard
          label="Responses this month"
          value={monthResponses}
          icon={<MessageSquare className="h-3.5 w-3.5" />}
          detail={`${allResponses.filter((r) => r.submittedAt >= today).length} today · ${allResponses.filter((r) => r.submittedAt >= week).length} this week`}
        />
        <StatCard
          label="Accounts at limit"
          value={reached.length}
          icon={<AlertTriangle className="h-3.5 w-3.5" />}
          detail={`${near.length} approaching a limit`}
        />
        <Link href="/admin/messages" className="col-span-2 rounded-xl border border-line bg-surface p-4 shadow-xs transition-colors hover:bg-subtle xl:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Contact inbox</p>
            <Inbox className="h-3.5 w-3.5 text-brand" />
          </div>
          <p className="mt-1.5 text-[24px] font-semibold tracking-[-0.03em] text-ink">{Number(messageTotal?.n ?? 0)}</p>
          <p className="text-[10.5px] text-muted">{Number(messageNew?.n ?? 0)} new messages</p>
        </Link>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Platform response activity"
          description="Daily submissions across every workspace · last 14 days"
          actions={
            <Link href="/admin/responses" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand">
              Responses <ArrowUpRight className="h-3 w-3" />
            </Link>
          }
        >
          {allResponses.length ? (
            <DashboardTrends days={days} height={232} />
          ) : (
            <div className="flex h-[232px] items-center justify-center rounded-lg border border-dashed border-line text-center text-[12px] text-muted">
              No submissions yet.
            </div>
          )}
        </Panel>

        <Panel title="Plan distribution" description="Accounts by assigned plan" flush>
          <div className="space-y-4 p-4 sm:p-5">
            {plans.map((plan) => (
              <div key={plan.id}>
                <div className="flex items-baseline justify-between">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                    <CreditCard className="h-3 w-3 text-faint" />
                    {plan.label}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted">{plan.count}</span>
                </div>
                <Progress className="mt-1.5" value={plan.count / maxPlan} />
              </div>
            ))}
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
              <div>
                <p className="text-[9.5px] uppercase tracking-[0.1em] text-faint">Tracked storage</p>
                <p className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold tabular-nums text-ink">
                  <HardDrive className="h-3.5 w-3.5 text-muted" />
                  {(storage / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <div>
                <p className="text-[9.5px] uppercase tracking-[0.1em] text-faint">Cover images</p>
                <p className="mt-1 text-[14px] font-semibold tabular-nums text-ink">
                  {allForms.filter((f) => f.coverKey).length}
                </p>
              </div>
            </div>
            <Link
              href="/admin/plans"
              className="flex items-center justify-between rounded-lg border border-line bg-canvas/50 px-3 py-2 text-[11px] font-medium text-muted transition-colors hover:text-ink"
            >
              Manage plans & entitlements <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr] xl:items-start">
        <Panel title="Most active forms" description="Across every workspace" flush>
          {top.length ? (
            <Table minWidth="min-w-[560px]">
              <thead>
                <tr>
                  <Th>Form</Th>
                  <Th>Owner</Th>
                  <Th>Status</Th>
                  <Th align="right">Responses</Th>
                </tr>
              </thead>
              <tbody>
                {top.map(({ form, count, owner }) => (
                  <Tr key={form.id}>
                    <Td>
                      <Link href={`/admin/forms/${form.id}`} className="block max-w-[220px] truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                        {form.title}
                      </Link>
                    </Td>
                    <Td className="max-w-[180px] truncate text-[11.5px] text-muted">{owner?.email ?? "Deleted owner"}</Td>
                    <Td><StatusBadge status={form.status} /></Td>
                    <Td align="right" className="tabular-nums text-muted">{count}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="px-5 py-12 text-center text-[12px] text-muted">No forms yet.</div>
          )}
        </Panel>

        <Panel
          title="Recent activity"
          description="Latest recorded platform events"
          flush
          actions={
            <Link href="/admin/activity" className="text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand">
              All events
            </Link>
          }
        >
          {events.length ? (
            <ul className="divide-y divide-line">
              {events.slice(0, 7).map((event) => (
                <li key={event.id} className="flex items-start gap-2.5 px-4 py-2.5 sm:px-5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-ink">
                      {event.eventType.replaceAll(".", " · ")}
                    </p>
                    <p className="truncate text-[10px] text-faint">
                      {event.actorType}
                      {event.actorId ? ` ${event.actorId.slice(0, 8)}` : ""} · {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                  <Badge tone={event.result === "success" ? "success" : "danger"}>{event.result}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center text-[12px] text-muted">No recorded activity yet.</div>
          )}
        </Panel>
      </div>

      {attention.length > 0 && (
        <Panel
          title="Accounts needing attention"
          description="At or approaching a plan limit"
          actions={<Badge tone="warning">{attention.length}</Badge>}
          flush
        >
          <Table minWidth="min-w-[620px]">
            <thead>
              <tr>
                <Th>Creator</Th>
                <Th>Plan</Th>
                <Th>Usage</Th>
                <Th>Status</Th>
                <Th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {attention.map(({ creator, usage: u }) => {
                const hit = Object.keys(u.usage).find((key) => {
                  const value = u.usage[key as keyof typeof u.usage];
                  const limit = u.limits[key as keyof typeof u.limits];
                  return limit > 0 && value >= limit;
                });
                return (
                  <Tr key={creator.id}>
                    <Td>
                      <Link href={`/admin/creators/${creator.id}`} className="block max-w-[220px] truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                        {creator.name}
                      </Link>
                      <span className="text-[10px] text-faint">{creator.email}</span>
                    </Td>
                    <Td><Badge tone="brand" className="capitalize">{creator.planId}</Badge></Td>
                    <Td className="text-[11.5px] text-muted">
                      {hit ? `${hit} at limit` : "Approaching a limit"}
                    </Td>
                    <Td>
                      <Badge tone={hit ? "danger" : "warning"} dot>
                        {hit ? "At limit" : "Near limit"}
                      </Badge>
                    </Td>
                    <Td>
                      <Link href={`/admin/creators/${creator.id}`} className="text-faint hover:text-ink">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </Panel>
      )}
    </div>
  );
}

export const metadata = { title: { absolute: "Overview · Admin · FormBox" } };
