import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { formPages, forms, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { lockedUsage, limitError } from "@/lib/usage";
import { randomSlug, slugify } from "@/lib/utils";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const original = await ownedForm(id);
    if (!original) return fail("Not found", 404);
    const [qs, pages] = await Promise.all([
      db.select().from(questions).where(eq(questions.formId, id)),
      db.select().from(formPages).where(eq(formPages.formId, id)),
    ]);
    const result = await db.transaction(async (tx) => {
      const usage = await lockedUsage(tx, original.ownerId);
      if (usage.forms >= usage.limits.forms) return { error: limitError("Forms", usage.forms, usage.limits.forms) };
      if (qs.length > usage.limits.questions) return { error: limitError("Questions", qs.length, usage.limits.questions) };
      const [copy] = await tx
        .insert(forms)
        .values({
          ownerId: original.ownerId,
          title: `${original.title} (Copy)`,
          description: original.description,
          slug: `${slugify(original.title) || "form"}-${randomSlug()}`,
          status: "draft",
          settings: original.settings,
        })
        .returning();
      if (pages.length) {
        await tx.insert(formPages).values(pages.map((page) => ({ formId: copy.id, title: page.title, description: page.description, position: page.position })));
      }
      if (qs.length) {
        const ids = new Map(qs.map((question) => [question.id, randomUUID()]));
        await tx.insert(questions).values(
          qs.map((question) => ({
            id: ids.get(question.id),
            formId: copy.id,
            type: question.type,
            title: question.title,
            description: question.description,
            required: question.required,
            options: question.options,
            settings: question.settings,
            page: question.page,
            position: question.position,
            conditional: question.conditional
              ? {
                  ...question.conditional,
                  rules: question.conditional.rules.map((rule) => ({
                    ...rule,
                    questionId: ids.get(rule.questionId) ?? rule.questionId,
                  })),
                }
              : null,
          }))
        );
      }
      return { copy };
    });
    if ("error" in result) return fail(result.error!, 403);
    return NextResponse.json({ form: result.copy }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
