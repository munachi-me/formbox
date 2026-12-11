import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, responses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { DashboardTrends } from "@/components/DashboardTrends";
import {
  Badge,
  EmptyState,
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
import { dateKeyInTimeZone, formatDate, shiftDateKey, timeAgo } from "@/lib/utils";
import { ArrowUpRight, BarChart3, ChartNoAxesCombined, Files, Globe2, MessageSquare } from "lucide-react";

export default async function OverallAnalytics() {
  const user = (await getCurrentUser())!;
  const preferences = await getUserPreferences(user.id);
  const allForms = await db
    .select()
    .from(forms)
    .where(eq(forms.ownerId, user.id))
    .orderBy(desc(forms.updatedAt));
  const mine = allForms.length
    ? await db
        .select()
        .from(responses)
        .where(
          inArray(
            responses.formId,
            allForms.map((form) => form.id)
          )
        )
        .orderBy(desc(responses.submittedAt))
    : [];
  const total = mine.length;
  const published = allForms.filter((f) => f.status === "published").length;
  const data = allForms
    .map((form) => ({
      form,
      count: mine.filter((r) => r.formId === form.id).length,
      last: mine.find((r) => r.formId === form.id)?.submittedAt ?? null,
    }))
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...data.map((d) => d.count));

  const todayKey = dateKeyInTimeZone(new Date(), preferences.timezone);
  const days = Array.from({ length: 14 }, (_, i) => {
    const key = shiftDateKey(todayKey, -13 + i);
    return {
      label: formatDate(new Date(`${key}T00:00:00Z`), { timeZone: "UTC", dateFormat: preferences.dateFormat }),
      count: mine.filter((r) => dateKeyInTimeZone(r.submittedAt, preferences.timezone) === key).length,
    };
  });
  const last14 = days.reduce((n, d) => n + d.count, 0);
  const last7 = days.slice(7).reduce((n, d) => n + d.count, 0);
  const previous7 = days.slice(0, 7).reduce((n, d) => n + d.count, 0);
  const change = last7 - previous7;
  const lastResponse = mine[0]?.submittedAt ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Analytics"
        title="Analytics"
        description="A clear picture of how your forms are performing."
        actions={
          <Link
            href="/dashboard/forms"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-xs hover:bg-subtle"
          >
            <Files className="h-4 w-4" /> Manage forms
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Forms" value={allForms.length} icon={<Files className="h-3.5 w-3.5" />} detail={`${allForms.length - published} not published`} />
        <StatCard label="Published" value={published} icon={<Globe2 className="h-3.5 w-3.5" />} detail="Live public forms" tone="brand" />
        <StatCard label="Total responses" value={total} icon={<MessageSquare className="h-3.5 w-3.5" />} detail={`${last14} in the last 14 days`} />
        <StatCard label="Avg. per form" value={allForms.length ? (total / allForms.length).toFixed(1) : "0"} icon={<ChartNoAxesCombined className="h-3.5 w-3.5" />} detail="Across all forms" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr] xl:items-start">
        <Panel title="Response activity" description="Daily submissions across every form · last 14 days">
          {total ? (
            <DashboardTrends days={days} height={232} />
          ) : (
            <div className="flex h-[232px] items-center justify-center rounded-lg border border-dashed border-line text-center text-[12px] text-muted">
              No responses yet. Publish a form and share its link.
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Top forms" description="By total responses" flush>
            {data.filter((d) => d.count > 0).length ? (
              <ul className="divide-y divide-line">
                {data
                  .filter((d) => d.count > 0)
                  .slice(0, 5)
                  .map(({ form, count }) => (
                    <li key={form.id}>
                      <Link
                        href={`/dashboard/forms/${form.id}/analytics`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle/60 sm:px-5"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                          <BarChart3 className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-medium text-ink">{form.title}</span>
                          <span className="mt-0.5 block text-[10.5px] text-faint">{count} responses</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-faint" />
                      </Link>
                    </li>
                  ))}
              </ul>
            ) : (
              <div className="px-5 py-12 text-center text-[12px] text-muted">
                Responses will show up here as they arrive.
              </div>
            )}
          </Panel>

          <Panel title="Momentum" description="Last 7 days vs the 7 before" flush>
            <dl className="divide-y divide-line text-[11.5px]">
              <div className="flex items-center justify-between px-4 py-2.5 sm:px-5">
                <dt className="text-muted">Last 7 days</dt>
                <dd className="font-medium tabular-nums text-ink">{last7}</dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 sm:px-5">
                <dt className="text-muted">Previous 7 days</dt>
                <dd className="font-medium tabular-nums text-ink">{previous7}</dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 sm:px-5">
                <dt className="text-muted">Net change</dt>
                <dd className={change >= 0 ? "font-medium tabular-nums text-emerald-600 dark:text-emerald-400" : "font-medium tabular-nums text-red-600 dark:text-red-400"}>
                  {change > 0 ? "+" : ""}
                  {change}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 sm:px-5">
                <dt className="text-muted">Last response</dt>
                <dd className="font-medium text-ink">{lastResponse ? timeAgo(lastResponse) : "—"}</dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>

      <Panel title="Form performance" description="Every form, with its share of your total responses" flush>
        {data.length ? (
          <Table minWidth="min-w-[680px]">
            <thead>
              <tr>
                <Th>Form</Th>
                <Th>Status</Th>
                <Th align="right">Responses</Th>
                <Th className="w-[28%]">Share</Th>
                <Th>Last response</Th>
                <Th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {data.map(({ form, count, last }) => (
                <Tr key={form.id}>
                  <Td>
                    <Link
                      href={`/dashboard/forms/${form.id}/analytics`}
                      className="block max-w-[280px] truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand"
                    >
                      {form.title}
                    </Link>
                  </Td>
                  <Td>
                    <StatusBadge status={form.status} />
                  </Td>
                  <Td align="right" className="tabular-nums text-muted">{count}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Progress value={count / max} className="flex-1" />
                      <span className="w-9 text-right text-[10.5px] tabular-nums text-faint">
                        {total ? Math.round((count / total) * 100) : 0}%
                      </span>
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted">
                    {last ? timeAgo(last) : "—"}
                  </Td>
                  <Td>
                    <Link
                      href={`/dashboard/forms/${form.id}/responses`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-strong hover:underline dark:text-brand"
                    >
                      View <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={<ChartNoAxesCombined className="h-5 w-5" />}
              title="No forms to analyze yet"
              description="Create and publish a form to see performance here."
              action={
                <Link href="/dashboard/forms" className="text-[12px] font-semibold text-brand-strong dark:text-brand">
                  Go to forms →
                </Link>
              }
            />
          </div>
        )}
      </Panel>

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Tip</Badge>
            <p className="text-[12px] text-muted">
              Open a form&apos;s analytics to see per-question distributions and averages.
            </p>
          </div>
          <Link
            href={`/dashboard/forms/${data[0]?.form.id}/analytics`}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand"
          >
            View top form <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}

export const metadata = { title: "Analytics" };
