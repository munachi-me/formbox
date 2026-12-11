import Link from "next/link";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { answers, forms, responses } from "@/db/schema";
import { displayAnswer } from "@/lib/answers";
import { getCurrentUser } from "@/lib/auth";
import { usageFor } from "@/lib/usage";
import { getUserPreferences } from "@/lib/preferences";
import { DashboardTrends } from "@/components/DashboardTrends";
import { NewFormButton } from "@/components/NewFormButton";
import { UsagePanel } from "@/components/UsagePanel";
import {
  Badge,
  ButtonLink,
  EmptyState,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { dateKeyInTimeZone, formatDate, shiftDateKey, timeAgo } from "@/lib/utils";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Files,
  Globe2,
  Inbox,
  LayoutTemplate,
  MessageSquare,
  Plus,
} from "lucide-react";

export default async function Dashboard() {
  const user = (await getCurrentUser())!;
  const [allForms, account, preferences] = await Promise.all([
    db.select().from(forms).where(eq(forms.ownerId, user.id)).orderBy(desc(forms.updatedAt)),
    usageFor(user.id),
    getUserPreferences(user.id),
  ]);

  const formIds = allForms.map((f) => f.id);
  const now = new Date();
  const todayKey = dateKeyInTimeZone(now, preferences.timezone);
  const timeZone = preferences.timezone;
  const dayStart = sql`((date_trunc('day', now() at time zone ${timeZone})) at time zone ${timeZone})`;
  const weekStart = sql`((date_trunc('day', now() at time zone ${timeZone}) - interval '6 days') at time zone ${timeZone})`;
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86_400_000);
  const dayKey = sql<string>`to_char(${responses.submittedAt} at time zone ${timeZone}, 'YYYY-MM-DD')`;

  const [statsRows, countRows, recentResponses, dailyRows] = formIds.length
    ? await Promise.all([
        db
          .select({
            total: sql<number>`count(*)::int`,
            today: sql<number>`count(*) filter (where ${responses.submittedAt} >= ${dayStart})::int`,
            week: sql<number>`count(*) filter (where ${responses.submittedAt} >= ${weekStart})::int`,
          })
          .from(responses)
          .where(inArray(responses.formId, formIds)),
        db
          .select({ formId: responses.formId, value: count() })
          .from(responses)
          .where(inArray(responses.formId, formIds))
          .groupBy(responses.formId),
        db
          .select()
          .from(responses)
          .where(inArray(responses.formId, formIds))
          .orderBy(desc(responses.submittedAt))
          .limit(6),
        db
          .select({ date: dayKey, value: count() })
          .from(responses)
          .where(and(inArray(responses.formId, formIds), gte(responses.submittedAt, fourteenDaysAgo)))
          .groupBy(sql`1`),
      ])
    : [[{ total: 0, today: 0, week: 0 }], [] as { formId: string; value: number }[], [] as (typeof responses.$inferSelect)[], [] as { date: string; value: number }[]];
  const totalResponses = Number(statsRows[0]?.total ?? 0);
  const todayCount = Number(statsRows[0]?.today ?? 0);
  const weekCount = Number(statsRows[0]?.week ?? 0);
  const counts = new Map(countRows.map((row) => [row.formId, Number(row.value)]));
  const dailyCounts = new Map(dailyRows.map((row) => [row.date, Number(row.value)]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = shiftDateKey(todayKey, -13 + i);
    return {
      label: formatDate(new Date(`${date}T00:00:00Z`), { timeZone: "UTC", dateFormat: preferences.dateFormat }),
      count: dailyCounts.get(date) ?? 0,
    };
  });
  const last14 = days.reduce((n, d) => n + d.count, 0);

  const recentForms = [...allForms]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5);
  const recentAnswers = recentResponses.length
    ? await db
        .select({
          responseId: answers.responseId,
          value: answers.answerValue,
          snapshot: answers.questionSnapshot,
        })
        .from(answers)
        .where(inArray(answers.responseId, recentResponses.map((response) => response.id)))
    : [];
  const previews = new Map<string, string>();
  for (const answer of recentAnswers) {
    if (previews.has(answer.responseId)) continue;
    const value = displayAnswer(answer.value);
    if (value !== "—") previews.set(answer.responseId, `${answer.snapshot.title}: ${value}`);
  }
  const published = allForms.filter((f) => f.status === "published").length;
  const drafts = allForms.filter((f) => f.status === "draft").length;
  const avg = allForms.length ? (totalResponses / allForms.length).toFixed(1) : "0";
  const monthLimit = account.limits.monthlyResponses;
  const remaining = Math.max(0, monthLimit - account.usage.monthlyResponses);

  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: preferences.timezone, hour: "numeric", hourCycle: "h23" }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Overview"
        title={`${greeting}, ${user.name.split(" ")[0]}.`}
        description="A clear view of your forms, responses, and plan usage."
        actions={
          <>
            <ButtonLink href="/dashboard/templates" variant="outline">
              <LayoutTemplate className="h-4 w-4" /> Templates
            </ButtonLink>
            <NewFormButton />
          </>
        }
      />

      {allForms.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-lg">
              <Badge tone="brand">First steps</Badge>
              <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-ink">
                Your workspace is ready.
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                Start from a blank canvas or choose a template. Add questions, publish, and share a
                link — responses will appear here as they arrive.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <NewFormButton label="Create your first form" />
                <ButtonLink href="/dashboard/templates" variant="outline">
                  Browse templates <ArrowRight className="h-4 w-4" />
                </ButtonLink>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 lg:w-[360px]">
              {[
                { icon: Plus, label: "Build", detail: "Add questions" },
                { icon: Globe2, label: "Publish", detail: "Share a link" },
                { icon: ChartNoAxesCombined, label: "Learn", detail: "Read responses" },
              ].map((step) => (
                <div key={step.label} className="rounded-lg border border-line bg-canvas/60 p-3">
                  <step.icon className="h-4 w-4 text-brand" />
                  <p className="mt-2.5 text-[11.5px] font-semibold text-ink">{step.label}</p>
                  <p className="text-[10.5px] text-faint">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Forms"
          value={allForms.length}
          icon={<Files className="h-3.5 w-3.5" />}
          detail={`${published} published · ${drafts} draft${drafts === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Total responses"
          value={totalResponses}
          icon={<MessageSquare className="h-3.5 w-3.5" />}
          detail={
            todayCount > 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400">+{todayCount} today</span>
            ) : (
              `${weekCount} in the last 7 days`
            )
          }
        />
        <StatCard
          label="This month"
          value={account.usage.monthlyResponses}
          icon={<CalendarDays className="h-3.5 w-3.5" />}
          detail={`${remaining} left of ${monthLimit} · ${account.plan} plan`}
          tone="brand"
        />
        <StatCard
          label="Avg. per form"
          value={avg}
          icon={<ChartNoAxesCombined className="h-3.5 w-3.5" />}
          detail="Across all forms"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        <Panel
          title="Response activity"
          description="Daily submissions over the last 14 days"
          actions={
            <Link
              href="/dashboard/analytics"
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand"
            >
              Analytics <ArrowUpRight className="h-3 w-3" />
            </Link>
          }
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                {last14}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                responses in 14 days · {(last14 / 14).toFixed(1)} per day
              </p>
            </div>
            <Badge tone={weekCount > 0 ? "success" : "neutral"} dot>
              {weekCount > 0 ? `${weekCount} this week` : "No responses this week"}
            </Badge>
          </div>
          {totalResponses ? (
            <DashboardTrends days={days} />
          ) : (
            <div className="flex h-[216px] items-center justify-center rounded-lg border border-dashed border-line text-center text-[12px] text-muted">
              Publish a form and share its link to see activity here.
            </div>
          )}
        </Panel>

        <UsagePanel userId={user.id} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr] xl:items-start">
        <Panel
          title="Recent forms"
          description="Your latest work, ordered by last update"
          flush
          actions={
            <Link
              href="/dashboard/forms"
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {recentForms.length ? (
            <Table minWidth="min-w-[520px]">
              <thead>
                <tr>
                  <Th>Form</Th>
                  <Th>Status</Th>
                  <Th align="right">Responses</Th>
                  <Th align="right">Updated</Th>
                </tr>
              </thead>
              <tbody>
                {recentForms.map((form) => (
                  <Tr key={form.id}>
                    <Td>
                      <Link
                        href={`/dashboard/forms/${form.id}/builder`}
                        className="group inline-flex max-w-[260px] items-center gap-1.5 truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand"
                      >
                        <span className="truncate">{form.title}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </Td>
                    <Td>
                      <StatusBadge
                        status={
                          form.status === "published" && form.settings.closed
                            ? "closed"
                            : form.status
                        }
                      />
                    </Td>
                    <Td align="right" className="tabular-nums text-muted">
                      {counts.get(form.id) ?? 0}
                    </Td>
                    <Td align="right" className="whitespace-nowrap text-[11.5px] text-muted">
                      {formatDate(form.updatedAt, { timeZone: preferences.timezone, dateFormat: preferences.dateFormat })}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <div className="p-4">
              <EmptyState
                icon={<Files className="h-5 w-5" />}
                title="No forms yet"
                description="Start from scratch or try a template."
                action={<NewFormButton label="Create form" size="sm" />}
              />
            </div>
          )}
        </Panel>

        <Panel
          title="Recent activity"
          description="Latest responses across your forms"
          flush
          actions={<Inbox className="h-3.5 w-3.5 text-faint" />}
        >
          {recentResponses.length ? (
            <ul className="divide-y divide-line">
              {recentResponses.map((response) => {
                const form = allForms.find((f) => f.id === response.formId);
                const preview = previews.get(response.id);
                return (
                  <li key={response.id}>
                    <Link
                      href={`/dashboard/forms/${response.formId}/responses`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle/60 sm:px-5"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                        <Inbox className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-medium text-ink">
                          {form?.title ?? "Deleted form"}
                        </span>
                        <span className="block truncate text-[10.5px] text-faint">
                          {preview ?? response.respondentEmail ?? "Anonymous respondent"}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10.5px] text-faint">
                        {timeAgo(response.submittedAt)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center text-[12px] text-muted">
              Responses will appear here as they arrive.
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

export const metadata = { title: "Overview" };
