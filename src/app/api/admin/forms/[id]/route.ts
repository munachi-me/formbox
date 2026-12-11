import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { formPages, forms, questions } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { audit } from "@/lib/audit";
import { fail, errorResponse, safeId } from "@/lib/api";
import { updateFormSchema } from "@/lib/validation";
import { randomSlug, slugify } from "@/lib/utils";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await adminGuard(req, true);
  if (guard.error) return guard.error;
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const [form] = await db.select().from(forms).where(eq(forms.id, id));
    if (!form) return fail("Not found", 404);
    const data = updateFormSchema.parse(await req.json());
    if (data.status === "published" && !(await db.select().from(questions).where(eq(questions.formId, id)).limit(1)).length) {
      return fail("Add a question before publishing");
    }
    const [updated] = await db
      .update(forms)
      .set({ ...data, updatedAt: new Date(), ...(data.status === "published" ? { publishedAt: form.publishedAt ?? new Date() } : {}) })
      .where(eq(forms.id, id))
      .returning();
    await audit(data.status ? `form.${data.status}` : "form.updated", "admin", guard.name, "form", id);
    return NextResponse.json({ form: updated });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await adminGuard(req, true);
  if (guard.error) return guard.error;
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const [original] = await db.select().from(forms).where(eq(forms.id, id));
    if (!original) return fail("Not found", 404);
    const [qs, pages] = await Promise.all([
      db.select().from(questions).where(eq(questions.formId, id)),
      db.select().from(formPages).where(eq(formPages.formId, id)),
    ]);
    const [copy] = await db
      .insert(forms)
      .values({
        ownerId: original.ownerId,
        title: `${original.title} (Copy)`,
        description: original.description,
        slug: `${slugify(original.title) || "form"}-${randomSlug()}`,
        settings: original.settings,
      })
      .returning();
    if (pages.length) {
      await db.insert(formPages).values(pages.map((page) => ({ formId: copy.id, title: page.title, description: page.description, position: page.position })));
    }
    if (qs.length) {
      const ids = new Map(qs.map((question) => [question.id, randomUUID()]));
      await db.insert(questions).values(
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
    await audit("form.duplicated", "admin", guard.name, "form", copy.id, { source: id });
    return NextResponse.json({ form: copy }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await adminGuard(req, true);
  if (guard.error) return guard.error;
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const [form] = await db.select().from(forms).where(eq(forms.id, id));
    if (!form) return fail("Not found", 404);
    await audit("form.deleted", "admin", guard.name, "form", id, { ownerId: form.ownerId, title: form.title });
    await db.delete(forms).where(eq(forms.id, id));
    if (form.coverKey) {
      const { removeCover } = await import("@/lib/storage");
      await removeCover(form.coverKey).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
