import { NextResponse } from "next/server";
import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions, responses, managedTemplates, defaultFormSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createFormSchema } from "@/lib/validation";
import { getTemplate, type FormTemplate } from "@/lib/templates";
import { mapManagedTemplate } from "@/lib/template-library";
import { randomSlug, slugify } from "@/lib/utils";
import { lockedUsage, limitError } from "@/lib/usage";
import { audit } from "@/lib/audit";
import { fail, errorResponse, sameOrigin } from "@/lib/api";

const FEATURE_LABELS: Record<string, string> = {
  basicAnalytics: "basic analytics",
  csvExport: "CSV export",
  advancedAnalytics: "advanced analytics",
  removeBranding: "branding removal",
  customThemes: "custom themes",
  teams: "team workflows",
};

export async function GET() {
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized",401);
  try {
    const list = await db.select().from(forms).where(eq(forms.ownerId,user.id)).orderBy(desc(forms.updatedAt));
    const counts = list.length
      ? await db
          .select({ formId: responses.formId, count: count() })
          .from(responses)
          .where(inArray(responses.formId, list.map((form) => form.id)))
          .groupBy(responses.formId)
      : [];
    const countByForm = new Map(counts.map((row) => [row.formId, Number(row.count)]));
    return NextResponse.json({ forms: list.map((form) => ({ ...form, responseCount: countByForm.get(form.id) ?? 0 })) });
  } catch(e) { return errorResponse(e); }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin",403);
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized",401);
  try {
    const body = await req.json(); const data = createFormSchema.parse(body);
    const templateKey = typeof body.templateId === "string" ? body.templateId.trim() : "";
    let template: FormTemplate | undefined;
    let managedTemplateId: string | undefined;

    if (templateKey) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(templateKey);
      const [managed] = await db
        .select()
        .from(managedTemplates)
        .where(isUuid ? eq(managedTemplates.id, templateKey) : eq(managedTemplates.slug, templateKey))
        .limit(1);
      if (managed) {
        if (managed.status !== "published") return fail("Unknown or unpublished template");
        template = mapManagedTemplate(managed);
        managedTemplateId = managed.id;
      } else {
        // Fallback for environments where the built-in catalogue has not been seeded yet.
        template = getTemplate(templateKey);
      }
    }
    if (templateKey && !template) return fail("Unknown or unpublished template");

    const slug = `${slugify(data.title) || "form"}-${randomSlug()}`;
    const outcome = await db.transaction(async tx=>{
      const usage=await lockedUsage(tx,user.id);
      if(usage.forms>=usage.limits.forms)return {error:limitError("Forms",usage.forms,usage.limits.forms)};
      if((template?.questions.length??0)>usage.limits.questions)return {error:limitError("Questions",template!.questions.length,usage.limits.questions)};
      if(template?.requiredFeature && !usage.features[template.requiredFeature]) {
        return {error:`This template uses ${FEATURE_LABELS[template.requiredFeature] ?? "a paid feature"}, which is not available on your plan. Paid features are coming soon.`};
      }
      const [form] = await tx.insert(forms).values({
        ownerId:user.id,
        title:data.title,
        description:data.description,
        slug,
        settings:{...defaultFormSettings,...(template?.settings??{})},
      }).returning();
      if (template?.questions.length) await tx.insert(questions).values(template.questions.map((q,position)=>({...q, formId:form.id, position})));
      return {form};
    });
    if("error" in outcome)return fail(outcome.error!,403);
    const form=outcome.form!;
    if (managedTemplateId) {
      await db.update(managedTemplates)
        .set({useCount:sql`${managedTemplates.useCount} + 1`})
        .where(eq(managedTemplates.id,managedTemplateId));
    }
    await audit("form.created","creator",user.id,"form",form.id,{
      title:form.title,
      ...(template ? {template:template.slug} : {}),
    });
    return NextResponse.json({form}, {status:201});
  } catch(e) { return errorResponse(e); }
}
