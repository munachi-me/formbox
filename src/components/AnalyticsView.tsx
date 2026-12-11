"use client";

import Link from "next/link";
import type { Form, QuestionType } from "@/db/schema";
import type { DateFormatPreference } from "@/lib/preferences-shared";
import { formatDate } from "@/lib/utils";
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
  ChartNoAxesCombined,
  Clock3,
  Eye,
  MessageSquare,
  Star,
  TrendingDown,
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

function duration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}

export function AnalyticsView({
  form,
  total,
  range,
  trends,
  insights,
  dateFormat = "medium",
  views,
  starts,
  completionRate,
  abandonmentRate,
  averageSeconds,
  previousTotal,
  change,
}: {
  form: Form;
  total: number;
  range: string;
  trends: { date: string; count: number }[];
  insights: Insight[];
  timeZone?: string;
  dateFormat?: DateFormatPreference;
  views: number;
  starts: number;
  completionRate: number | null;
  abandonmentRate: number | null;
  averageSeconds: number | null;
  previousTotal: number;
  change: number | null;
}) {
  const days = trends.map((trend) => ({
    ...trend,
    label: formatDate(new Date(`${trend.date}T00:00:00Z`), { timeZone: "UTC", dateFormat }),
  }));
  const rangeTotal = days.reduce((n, d) => n + d.count, 0);
  const answered = insights.reduce((n, i) => n + i.answered, 0);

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
          description="Insights computed from the responses and visits you actually collected."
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

      <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-1">
        {["7", "30", "90"].map((value) => (
          <Link
            key={value}
            href={`?range=${value}`}
            className={`rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors ${range === value ? "bg-subtle text-ink" : "text-muted hover:text-ink"}`}
          >
            {value} days
          </Link>
        ))}
        <span className="ml-auto px-2 text-[10.5px] text-faint">
          {previousTotal > 0 ? `${previousTotal} in previous period` : "No previous period data"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Submissions"
          value={total}
          icon={<MessageSquare className="h-3.5 w-3.5" />}
          detail={change === null ? `${rangeTotal} in range` : `${change >= 0 ? "+" : ""}${change}% vs previous`}
          tone="brand"
        />
        <StatCard
          label="Completion rate"
          value={completionRate === null ? "—" : `${completionRate}%`}
          icon={completionRate !== null && completionRate >= 50 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          detail={completionRate === null ? "Starts are not tracked yet" : `${abandonmentRate}% abandoned`}
        />
        <StatCard label="Avg. completion" value={duration(averageSeconds)} icon={<Clock3 className="h-3.5 w-3.5" />} detail={averageSeconds === null ? "Needs timed responses" : "From start to submit"} />
        <StatCard label="Starts" value={starts} icon={<Eye className="h-3.5 w-3.5" />} detail={`${views} unique views · ${answered} answers`} />
      </div>

      {!total && !starts ? (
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
            description={`Daily responses over the selected ${range}-day range`}
            actions={<Badge tone="neutral">{rangeTotal} in range</Badge>}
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
