import "server-only";
import { db } from "@/db/client";
import { notifications } from "@/db/schema";
import { getUserPreferences } from "./preferences";
import { usageFor } from "./usage";

async function insertNotification(input: {
  userId: string;
  type: "response" | "usage" | "security";
  title: string;
  body: string;
  href?: string;
  dedupeKey?: string;
}) {
  try {
    await db.insert(notifications).values(input).onConflictDoNothing();
  } catch (error) {
    console.error("Notification persistence failed", error instanceof Error ? error.name : "unknown");
  }
}

export async function notifyNewResponse(input: {
  ownerId: string;
  formId: string;
  formTitle: string;
  responseId: string;
  respondentEmail?: string | null;
}) {
  const prefs = await getUserPreferences(input.ownerId);
  if (!prefs.notifyResponses) return;
  await insertNotification({
    userId: input.ownerId,
    type: "response",
    title: `New response in ${input.formTitle}`,
    body: input.respondentEmail
      ? `${input.respondentEmail} submitted a response.`
      : "A new response was submitted.",
    href: `/dashboard/forms/${input.formId}/responses`,
    dedupeKey: `response:${input.responseId}`,
  });
}

export async function notifyUsageThresholds(ownerId: string) {
  const prefs = await getUserPreferences(ownerId);
  if (!prefs.notifyUsage) return;
  try {
    const account = await usageFor(ownerId);
    const monthKey = new Date().toISOString().slice(0, 7);
    const checks = [
      { key: `usage:monthly:${monthKey}:80`, value: account.usage.monthlyResponses, limit: account.limits.monthlyResponses, label: "monthly responses" },
      { key: `usage:monthly:${monthKey}:100`, value: account.usage.monthlyResponses, limit: account.limits.monthlyResponses, label: "monthly responses" },
      { key: "usage:stored:80", value: account.usage.storedResponses, limit: account.limits.storedResponses, label: "stored responses" },
      { key: "usage:stored:100", value: account.usage.storedResponses, limit: account.limits.storedResponses, label: "stored responses" },
    ];
    for (const check of checks) {
      if (check.limit <= 0) continue;
      const ratio = check.value / check.limit;
      const threshold = check.key.endsWith(":80") ? 0.8 : 1;
      if (ratio < threshold) continue;
      const percent = Math.round(ratio * 100);
      await insertNotification({
        userId: ownerId,
        type: "usage",
        title: `${percent}% of your ${check.label} used`,
        body: `${check.value.toLocaleString("en-US")} of ${check.limit.toLocaleString("en-US")} ${check.label} used. Review your plan and usage.`,
        href: "/dashboard/settings/plan",
        dedupeKey: check.key,
      });
    }
  } catch (error) {
    console.error("Usage notification check failed", error instanceof Error ? error.name : "unknown");
  }
}

export async function notifySecurity(userId: string, title: string, body: string) {
  const prefs = await getUserPreferences(userId);
  if (!prefs.notifySecurity) return;
  await insertNotification({
    userId,
    type: "security",
    title,
    body,
    href: "/dashboard/settings/security",
  });
}
