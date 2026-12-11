import { after, NextResponse } from "next/server";
import { and, count, eq, gte } from "drizzle-orm";
import { createHash } from "node:crypto";
import { db } from "@/db/client";
import { answers, formEvents, forms, questions, responses } from "@/db/schema";
import { submitResponseSchema } from "@/lib/validation";
import { lockedUsage, limitError } from "@/lib/usage";
import { platformValue } from "@/lib/platform";
import { validateAnswer } from "@/lib/answers";
import { visibleQuestions } from "@/lib/conditions";
import { notifyNewResponse, notifyUsageThresholds } from "@/lib/notifications";
import { dispatchResponseIntegrations } from "@/lib/integrations";
import { fail, errorResponse, sameOrigin } from "@/lib/api";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  try {
    const { slug } = await params;
    if (await platformValue("maintenance_mode", false)) return fail("FormBox is temporarily unavailable", 503);
    const [form] = await db.select().from(forms).where(eq(forms.slug, slug)).limit(1);
    if (!form || form.status !== "published") return fail("Form not found", 404);
    if (form.settings.closed) return fail("This form is closed", 403);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipHash = createHash("sha256").update(`${ip}:${slug}:${process.env.AUTH_SECRET ?? "local"}`).digest("hex");
    const [recent] = await db
      .select({ n: count() })
      .from(responses)
      .where(and(eq(responses.formId, form.id), eq(responses.ipHash, ipHash), gte(responses.submittedAt, new Date(Date.now() - 60_000))));
    if (Number(recent?.n ?? 0) >= 5) return fail("Too many submissions. Please wait a minute.", 429);
    if (!form.settings.allowMultipleSubmissions) {
      const [prior] = await db
        .select({ id: responses.id })
        .from(responses)
        .where(and(eq(responses.formId, form.id), eq(responses.ipHash, ipHash)))
        .limit(1);
      if (prior) return fail("You have already submitted this form", 409);
    }

    const data = submitResponseSchema.parse(await req.json());
    if (form.settings.collectEmail && !data.respondentEmail) return fail("Email address is required");
    const qs = await db.select().from(questions).where(eq(questions.formId, form.id));
    const ids = new Set(qs.map((question) => question.id));
    if (data.answers.some((answer) => !ids.has(answer.questionId)) || new Set(data.answers.map((answer) => answer.questionId)).size !== data.answers.length) {
      return fail("Invalid answers");
    }
    const answerMap = new Map(data.answers.map((answer) => [answer.questionId, answer.value]));
    const visible = visibleQuestions(qs, Object.fromEntries(answerMap));
    for (const question of visible) {
      const error = validateAnswer(question, answerMap.get(question.id) ?? null);
      if (error) return fail(error);
    }
    const parsedStart = data.startedAt ? new Date(data.startedAt) : null;
    const startedAt =
      parsedStart && parsedStart <= new Date() && parsedStart >= new Date(Date.now() - 24 * 60 * 60_000)
        ? parsedStart
        : null;

    const result = await db.transaction(async (tx) => {
      const usage = await lockedUsage(tx, form.ownerId);
      const [locked] = await tx.select().from(forms).where(eq(forms.id, form.id)).for("update");
      if (!locked || locked.status !== "published" || locked.settings.closed) return { error: "Form is no longer available", code: 403 };
      if (usage.monthly >= usage.limits.monthlyResponses) return { error: limitError("Monthly responses", usage.monthly, usage.limits.monthlyResponses), code: 403 };
      if (usage.total >= usage.limits.storedResponses) return { error: limitError("Stored responses", usage.total, usage.limits.storedResponses), code: 403 };
      if (locked.settings.responseLimit) {
        const [total] = await tx.select({ n: count() }).from(responses).where(eq(responses.formId, form.id));
        if (Number(total?.n ?? 0) >= locked.settings.responseLimit) return { error: "This form has reached its response limit", code: 403 };
      }
      if (!locked.settings.allowMultipleSubmissions) {
        const [prior] = await tx.select({ id: responses.id }).from(responses).where(and(eq(responses.formId, form.id), eq(responses.ipHash, ipHash))).limit(1);
        if (prior) return { error: "You have already submitted this form", code: 409 };
      }
      const [response] = await tx
        .insert(responses)
        .values({ formId: form.id, respondentEmail: data.respondentEmail || null, ipHash, startedAt })
        .returning();
      if (visible.length) {
        await tx.insert(answers).values(
          visible.map((question) => ({
            responseId: response.id,
            questionId: question.id,
            questionSnapshot: { title: question.title, type: question.type, required: question.required },
            answerValue: answerMap.get(question.id) ?? null,
          }))
        );
      }
      if (data.visitorId) {
        await tx.insert(formEvents).values({ formId: form.id, visitorId: data.visitorId, eventType: "submit", ipHash });
      }
      await tx.insert((await import("@/db/schema")).auditEvents).values({
        eventType: "response.submitted",
        actorType: "respondent",
        targetType: "response",
        targetId: response.id,
        metadata: { formId: form.id },
      });
      return { ok: true, responseId: response.id };
    });
    if ("error" in result) return fail(result.error!, result.code);

    after(async () => {
      await Promise.allSettled([
        notifyNewResponse({
          ownerId: form.ownerId,
          formId: form.id,
          formTitle: form.title,
          responseId: result.responseId,
          respondentEmail: data.respondentEmail || null,
        }),
        notifyUsageThresholds(form.ownerId),
        dispatchResponseIntegrations({
          form: { id: form.id, title: form.title, slug: form.slug },
          responseId: result.responseId,
          respondentEmail: data.respondentEmail || null,
          answers: visible.map((question) => ({
            questionId: question.id,
            title: question.title,
            type: question.type,
            value: answerMap.get(question.id) ?? null,
          })),
        }),
      ]);
    });
    return NextResponse.json({ ok: true, message: form.settings.confirmationMessage }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
