import { NextResponse } from "next/server";
import { eq, desc } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions, responses, managedTemplates, defaultFormSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createFormSchema } from "@/lib/validation";
import { getTemplate } from "@/lib/templates";
import { randomSlug, slugify } from "@/lib/utils";
import { lockedUsage, limitError } from "@/lib/usage";
import { audit } from "@/lib/audit";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function GET() {
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized",401);
  try {
    const list = await db.select().from(forms).where(eq(forms.ownerId,user.id)).orderBy(desc(forms.updatedAt));
    const counts = await db.select({formId:responses.formId}).from(responses);
    return NextResponse.json({ forms: list.map(f => ({...f, responseCount: counts.filter(r => r.formId===f.id).length})) });
  } catch(e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin",403);
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized",401);
  try {
    const body = await req.json(); const data = createFormSchema.parse(body);
    let template = body.templateId ? getTemplate(body.templateId) : undefined;
    if (body.templateId && !template && typeof body.templateId === "string") {
      const [custom]=await db.select().from(managedTemplates).where(eq(managedTemplates.id,body.templateId)).limit(1);
      if(custom?.status==="published")template={id:custom.id,name:custom.title,description:custom.description,category:custom.category,icon:"Files",questions:custom.questions};
    }
    if (body.templateId && !template) return fail("Unknown or unpublished template");
    const slug = `${slugify(data.title) || "form"}-${randomSlug()}`;
    const outcome = await db.transaction(async tx=>{
      const usage=await lockedUsage(tx,user.id);
      if(usage.forms>=usage.limits.forms)return {error:limitError("Forms",usage.forms,usage.limits.forms)};
      if((template?.questions.length??0)>usage.limits.questions)return {error:limitError("Questions",template!.questions.length,usage.limits.questions)};
      const [form] = await tx.insert(forms).values({ ownerId:user.id, title:data.title, description:data.description, slug, settings: defaultFormSettings }).returning();
      if (template?.questions.length) await tx.insert(questions).values(template.questions.map((q,position)=>({...q, formId:form.id, position})));
      return {form};
    });
    if("error" in outcome)return fail(outcome.error!,403);
    const form=outcome.form!;
    await audit("form.created","member",user.id,"form",form.id,{title:form.title});
    return NextResponse.json({form}, {status:201});
  } catch(e) { return errorResponse(e); }
}
