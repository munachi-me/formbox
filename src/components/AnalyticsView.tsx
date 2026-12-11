"use client";

import Link from "next/link";
import type { Form, QuestionType } from "@/db/schema";
import type { DateFormatPreference } from "@/lib/preferences-shared";
import { dateKeyInTimeZone, formatDate, shiftDateKey } from "@/lib/utils";
import {
  Badge,
  ButtonLink,
  EmptyState,
  PageHeader,
  Panel,
  Progress,
  StatCard,
} from "./ui";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  MessageSquare,
  Star,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface Insight {
  id: string;
  title: string;
  type: QuestionType;
  answered: number;
  average: number | null;
  distribution: { name: string; value: number }[];
}

const CHOICE_TYPES: QuestionType[] = ["single_choice", "multiple_choice", "dropdown", "yes_no"];

function typeLabel(type: QuestionType) {
  return type.replaceAll("_", " ");
}

export function AnalyticsView({
  form,
  total,
  trends,
  insights,
  timeZone = "UTC",
  dateFormat = "medium",
}: {
  form: Form;
  total: number;
  trends: { date: string; count: number }[];
  insights: Insight[];
  timeZone?: string;
  dateFormat?: DateFormatPreference;
}) {
  const todayKey = dateKeyInTimeZone(new Date(), timeZone);
  const days = Array.from({ length: 14 }, (_, i) => {
    const key = shiftDateKey(todayKey, -13 + i);
    return {
      date: key,
      label: formatDate(new Date(`${key}T00:00:00Z`), { timeZone: "UTC", dateFormat }),
      count: trends.find((t) => t.date === key)?.count ?? 0,
    };
  });
  const last14 = days.reduce((n, d) => n + d.count, 0);
  const answered = insights.reduce((n, i) => n + i.answered, 0);
  const possible = total * Math.max(1, insights.length);
  const completion = possible ? Math.round((answered / possible) * 100) : 0;

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard/forms"
          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All forms
        </Link>
        <PageHeader
          className="mt-3"
          eyebrow={`Forms / ${form.title}`}
          title="Analytics"
          description="Insights computed from the responses you actually collected."
          actions={
            <>
              <ButtonLink href={`/dashboard/forms/${form.id}/responses`} variant="outline">
                <MessageSquare className="h-4 w-4" /> Responses
              </ButtonLink>
              <ButtonLink href={`/dashboard/forms/${form.id}/builder`}>
                Edit form <ArrowUpRight className="h-4 w-4" />
              </ButtonLink>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Submissions" value={total} icon={<MessageSquare className="h-3.5 w-3.5" />} detail="All time" tone="brand" />
        <StatCard label="Last 14 days" value={last14} icon={<CalendarDays className="h-3.5 w-3.5" />} detail="Recent activity" />
        <StatCard label="Answer rate" value={`${completion}%`} icon={<TrendingUp className="h-3.5 w-3.5" />} detail={`${answered} answer${answered === 1 ? "" : "s"} recorded`} />
        <StatCard label="Questions" value={insights.length} icon={<BarChart3 className="h-3.5 w-3.5" />} detail="On this form" />
      </div>

      {!total ? (
        <EmptyState
          icon={<ChartNoAxesCombined className="h-5 w-5" />}
          title="Insights start with a response"
          description="Share your published form to start collecting data. Charts appear here as soon as responses arrive."
          action={
            form.status === "published" ? (
              <ButtonLink href={`/f/${form.slug}`} target="_blank">
                Open public form <ArrowUpRight className="h-4 w-4" />
              </ButtonLink>
            ) : (
              <ButtonLink href={`/dashboard/forms/${form.id}/builder`}>
                Publish your form
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          <Panel
            title="Submissions over time"
            description="Daily responses for the last 14 days"
            actions={<Badge tone="neutral">{last14} in range</Badge>}
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={days} margin={{ top: 8, right: 6, left: -26, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--faint)" }} tickLine={false} axisLine={false} dy={6} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} domain={[0, (max: number) => Math.max(1, max)]} tick={{ fontSize: 10, fill: "var(--faint)" }} tickLine={false} axisLine={false} width={42} />
                  <Tooltip
                    cursor={{ stroke: "var(--line-strong)", strokeDasharray: "3 3" }}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid var(--line)",
                      background: "var(--elevated)",
                      boxShadow: "var(--shadow-md)",
                      fontSize: 11,
                    }}
                    labelStyle={{ color: "var(--muted)", fontSize: 10 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Responses"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill="url(#analyticsFill)"
                    activeDot={{ r: 3.5, strokeWidth: 2, stroke: "var(--surface)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            {insights.map((insight) => {
              const max = Math.max(1, ...insight.distribution.map((d) => d.value));
              return (
                <Panel
                  key={insight.id}
                  title={insight.title}
                  description={`${typeLabel(insight.type)} · ${insight.answered} answered`}
                  actions={
                    insight.average !== null ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand-strong">
                        <Star className="h-3 w-3" /> {insight.average} avg
                      </span>
                    ) : (
                      <Badge tone="neutral">{insight.answered}</Badge>
                    )
                  }
                >
                  {CHOICE_TYPES.includes(insight.type) && insight.distribution.length > 0 ? (
                    <ul className="space-y-3">
                      {insight.distribution.slice(0, 7).map((item) => (
                        <li key={item.name}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="truncate text-[12px] text-ink">{item.name}</span>
                            <span className="shrink-0 text-[11px] tabular-nums text-muted">
                              {item.value}
                              <span className="text-faint">
                                {" "}
                                · {Math.round((item.value / Math.max(1, insight.answered)) * 100)}%
                              </span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
                            <div
                              className="h-full rounded-full bg-brand transition-[width] duration-500"
                              style={{ width: `${(item.value / max) * 100}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : insight.average !== null ? (
                    <div>
                      <div className="flex items-end gap-2">
                        <p className="text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">
                          {insight.average}
                        </p>
                        <p className="pb-1 text-[11px] text-muted">
                          average across {insight.answered} answer{insight.answered === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="mt-4">
                        <Progress
                          value={
                            insight.average /
                            (insight.type === "rating" ? 5 : 10)
                          }
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[12px] leading-6 text-muted">
                        {insight.answered
                          ? `${insight.answered} text response${insight.answered === 1 ? "" : "s"} recorded. Read them individually in Responses.`
                          : "No answers yet."}
                      </p>
                      <Link
                        href={`/dashboard/forms/${form.id}/responses`}
                        className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand"
                      >
                        Read <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  )}
                </Panel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
