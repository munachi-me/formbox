import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions, responses, formPages } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { lockedUsage, limitError } from "@/lib/usage";
import { audit } from "@/lib/audit";
import { removeCover } from "@/lib/storage";
import { builderSaveSchema, updateFormSchema } from "@/lib/validation";
const getId = async (ctx: {params:Promise<{id:string}>}) => (await ctx.params).id;
export async function GET(_req:Request, ctx:{params:Promise<{id:string}>}) {
  const id=await getId(ctx); if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    const [qs, pages, responseCount] = await Promise.all([
      db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position)),
      db.select().from(formPages).where(eq(formPages.formId,id)).orderBy(asc(formPages.position)),
      db.select({ value: count() }).from(responses).where(eq(responses.formId,id)),
    ]);
    const pageList = pages.length ? pages : [{ id: "default", formId: id, title: "", description: "", position: 0, createdAt: new Date(), updatedAt: new Date() }];
    return NextResponse.json({form, questions:qs, pages:pageList, responseCount:Number(responseCount[0]?.value ?? 0)});
  } catch(e){ return errorResponse(e); }
}
export async function PATCH(req:Request, ctx:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const id=await getId(ctx); if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    const body=await req.json();
    if(body.questions !== undefined) {
      const data=builderSaveSchema.parse(body);
      const current=await db.select().from(questions).where(eq(questions.formId,id));
      const existingIds=new Set(current.map(q=>q.id));
      const sentIds=new Set(data.questions.map(q=>q.id).filter((value): value is string => Boolean(value)));
      // Prevent client-injected IDs from referring to questions on another form.
      for(const q of data.questions) if(q.id && !existingIds.has(q.id)) return fail("Invalid question ID");
      const pages=data.pages;
      const maxPage=Math.max(0, ...data.questions.map((q) => q.page));
      if(pages && pages.length < maxPage + 1) return fail("Question page does not exist");
      if(!pages && maxPage > 0) return fail("Sections must be saved with their page definitions");
      const conditionError=validateConditions(data.questions, sentIds);
      if(conditionError) return fail(conditionError);
      const result=await db.transaction(async tx => {
        const usage=await lockedUsage(tx,form.ownerId);
        if(data.questions.length>usage.limits.questions)return {error:limitError("Questions",data.questions.length,usage.limits.questions)};
        await tx.update(forms).set({title:data.title,description:data.description,settings:data.settings,updatedAt:new Date()}).where(eq(forms.id,id));
        if(pages) {
          await tx.delete(formPages).where(eq(formPages.formId,id));
          await tx.insert(formPages).values(pages.map((page, position) => ({formId:id,title:page.title,description:page.description,position})));
        }
        for(const q of current) if(!sentIds.has(q.id)) await tx.delete(questions).where(eq(questions.id,q.id));
        for(const q of data.questions) {
          const values={type:q.type,title:q.title,description:q.description,required:q.required,options:q.options,settings:q.settings,page:q.page,conditional:q.conditional ?? null,position:q.position,updatedAt:new Date()};
          if(q.id) await tx.update(questions).set(values).where(eq(questions.id,q.id));
          else await tx.insert(questions).values({...values,formId:id});
        }
        return {ok:true};
      });
      if("error" in result)return fail(result.error!,403);
    } else {
      const data=updateFormSchema.parse(body);
      if(data.status === "published") {
        const qs=await db.select().from(questions).where(eq(questions.formId,id));
        if(!qs.length) return fail("Add at least one question before publishing");
      }
      const result=await db.transaction(async tx=>{
        const usage=await lockedUsage(tx,form.ownerId);
        if(data.status==="published" && form.status!=="published" && usage.published>=usage.limits.publishedForms)return {error:limitError("Published forms",usage.published,usage.limits.publishedForms)};
        await tx.update(forms).set({...data,updatedAt:new Date(),...(data.status==="published"?{publishedAt:form.publishedAt??new Date()}: {})}).where(eq(forms.id,id));
        return {ok:true};
      });if("error" in result)return fail(result.error!,403);
    }
    if(body.status && body.status!==form.status)await audit(`form.${body.status}`,"creator",form.ownerId,"form",id);
    const [updated]=await db.select().from(forms).where(eq(forms.id,id));
    const [qs, pages]=await Promise.all([
      db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position)),
      db.select().from(formPages).where(eq(formPages.formId,id)).orderBy(asc(formPages.position)),
    ]);
    return NextResponse.json({form:updated,questions:qs,pages});
  } catch(e){ return errorResponse(e); }
}
export async function DELETE(req:Request, ctx:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const id=await getId(ctx); if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    await audit("form.deleted","creator",form.ownerId,"form",id,{title:form.title}); await db.delete(forms).where(eq(forms.id,id)); if(form.coverKey) await removeCover(form.coverKey).catch(()=>{}); return NextResponse.json({ok:true});
  } catch(e){ return errorResponse(e); }
}

type ConditionQuestion = {
  id?: string;
  page: number;
  conditional?: { action: "show" | "hide"; logic: "all" | "any"; rules: { questionId: string; operator: string; value?: string | number | boolean }[] } | null;
};

function validateConditions(questions: ConditionQuestion[], allowedIds: Set<string>) {
  const byId = new Map(questions.filter((q) => q.id).map((q) => [q.id!, q]));
  for (const question of questions) {
    if (!question.conditional) continue;
    for (const rule of question.conditional.rules) {
      if (!allowedIds.has(rule.questionId)) return "A conditional rule references a question that is no longer available";
      if (question.id && rule.questionId === question.id) return "A question cannot depend on itself";
      if (question.conditional.rules.filter((r) => r.questionId === rule.questionId).length > 1) return "A question cannot use the same condition twice";
    }
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    visiting.add(id);
    const question = byId.get(id);
    for (const rule of question?.conditional?.rules ?? []) {
      if (!visit(rule.questionId)) return false;
    }
    visiting.delete(id);
    visited.add(id);
    return true;
  };
  for (const id of byId.keys()) if (!visit(id)) return "Conditional rules cannot form a loop";
  return null;
}
