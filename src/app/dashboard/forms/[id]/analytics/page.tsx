import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { answers, questions, responses } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { dateKeyInTimeZone } from "@/lib/utils";
import { AnalyticsView, type Insight } from "@/components/AnalyticsView";

export default async function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const user = await getCurrentUser();
  if (!user) notFound();
  const preferences = await getUserPreferences(user.id);
  const qs = await db.select().from(questions).where(eq(questions.formId, id)).orderBy(asc(questions.position));
  const rs = await db.select().from(responses).where(eq(responses.formId, id));
  const as = await db.select().from(answers);
  const ids = new Set(rs.map((response) => response.id));
  const matched = as.filter((answer) => ids.has(answer.responseId));
  const days = new Map<string, number>();
  for (const response of rs) {
    const key = dateKeyInTimeZone(response.submittedAt, preferences.timezone);
    days.set(key, (days.get(key) ?? 0) + 1);
  }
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
  return (
    <AnalyticsView
      form={form}
      total={rs.length}
      trends={[...days].map(([date, count]) => ({ date, count }))}
      insights={insights}
      timeZone={preferences.timezone}
      dateFormat={preferences.dateFormat}
    />
  );
}

export const metadata = { title: "Form analytics" };
