import { notFound } from "next/navigation";
import { and, asc, count, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { answers, formEvents, questions, responses } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { dateKeyInTimeZone, shiftDateKey } from "@/lib/utils";
import { AnalyticsView, type Insight } from "@/components/AnalyticsView";

const RANGES = ["7", "30", "90"] as const;

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const user = await getCurrentUser();
  if (!user) notFound();
  const preferences = await getUserPreferences(user.id);
  const { range: requestedRange } = await searchParams;
  const range = RANGES.includes(requestedRange as (typeof RANGES)[number]) ? (requestedRange as (typeof RANGES)[number]) : "30";
  const days = Number(range);
  const now = new Date();
  const start = new Date(now.getTime() - days * 86_400_000);
  const previousStart = new Date(start.getTime() - days * 86_400_000);

  const [qs, rs, previousCount, matched, events] = await Promise.all([
    db.select().from(questions).where(eq(questions.formId, id)).orderBy(asc(questions.position)),
    db.select().from(responses).where(and(eq(responses.formId, id), gte(responses.submittedAt, start))),
    db.select({ value: count() }).from(responses).where(and(eq(responses.formId, id), gte(responses.submittedAt, previousStart), lt(responses.submittedAt, start))),
    db
      .select({ questionId: answers.questionId, answerValue: answers.answerValue })
      .from(answers)
      .innerJoin(responses, eq(answers.responseId, responses.id))
      .where(and(eq(responses.formId, id), gte(responses.submittedAt, start))),
    db
      .select({ visitorId: formEvents.visitorId, eventType: formEvents.eventType })
      .from(formEvents)
      .where(and(eq(formEvents.formId, id), gte(formEvents.createdAt, start))),
  ]);

  const dayCounts = new Map<string, number>();
  for (const response of rs) {
    const key = dateKeyInTimeZone(response.submittedAt, preferences.timezone);
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }
  const todayKey = dateKeyInTimeZone(now, preferences.timezone);
  const trends = Array.from({ length: days }, (_, index) => {
    const date = shiftDateKey(todayKey, -days + 1 + index);
    return { date, count: dayCounts.get(date) ?? 0 };
  });

  const insights: Insight[] = qs.map((question) => {
    const values = matched
      .filter((answer) => answer.questionId === question.id && answer.answerValue !== null && answer.answerValue !== "")
      .map((answer) => answer.answerValue);
    const distribution = new Map<string, number>();
    let sum = 0;
    let numeric = 0;
    for (const value of values) {
      if (typeof value === "number") {
        sum += value;
        numeric++;
      }
      if (Array.isArray(value)) {
        for (const item of value) distribution.set(item, (distribution.get(item) ?? 0) + 1);
      } else if (typeof value === "string" || typeof value === "boolean") {
        const key = typeof value === "boolean" ? (value ? "Yes" : "No") : value;
        distribution.set(key, (distribution.get(key) ?? 0) + 1);
      }
    }
    return {
      id: question.id,
      title: question.title,
      type: question.type,
      answered: values.length,
      average: numeric ? Math.round((sum / numeric) * 10) / 10 : null,
      distribution: [...distribution.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([name, value]) => ({ name, value })),
    };
  });

  const starts = new Set(events.filter((event) => event.eventType === "start").map((event) => event.visitorId)).size;
  const views = new Set(events.filter((event) => event.eventType === "view").map((event) => event.visitorId)).size;
  const completionRate = starts > 0 ? Math.min(100, Math.round((rs.length / starts) * 100)) : null;
  const completionTimes = rs
    .filter((response) => response.startedAt)
    .map((response) => (response.submittedAt.getTime() - response.startedAt!.getTime()) / 1000)
    .filter((seconds) => seconds >= 0 && seconds <= 86_400);
  const averageSeconds = completionTimes.length ? Math.round(completionTimes.reduce((sum, value) => sum + value, 0) / completionTimes.length) : null;
  const previous = Number(previousCount[0]?.value ?? 0);
  const change = previous > 0 ? Math.round(((rs.length - previous) / previous) * 100) : null;

  return (
    <AnalyticsView
      form={form}
      total={rs.length}
      range={range}
      trends={trends}
      insights={insights}
      timeZone={preferences.timezone}
      dateFormat={preferences.dateFormat}
      views={views}
      starts={starts}
      completionRate={completionRate}
      abandonmentRate={completionRate === null ? null : 100 - completionRate}
      averageSeconds={averageSeconds}
      previousTotal={previous}
      change={change}
    />
  );
}

export const metadata = { title: "Form analytics" };
