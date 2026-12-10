import { NextResponse } from "next/server";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions, responses, answers } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { lockedUsage, limitError } from "@/lib/usage";
import { audit } from "@/lib/audit";
import { removeCover } from "@/lib/storage";
import { builderSaveSchema, updateFormSchema } from "@/lib/validation";
const getId = async (ctx: {params:Promise<{id:string}>}) => (await ctx.params).id;
export async function GET(_req:Request, ctx:{params:Promise<{id:string}>}) {
  const id=await getId(ctx); if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));
    const rs=await db.select().from(responses).where(eq(responses.formId,id)).orderBy(asc(responses.submittedAt));
    const as=rs.length ? await db.select().from(answers).where(eq(answers.responseId,rs[0].id)) : [];
    void as;
    return NextResponse.json({form, questions:qs, responseCount:rs.length});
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
      const sentIds=new Set(data.questions.map(q=>q.id).filter(Boolean));
      // Prevent client-injected IDs from referring to questions on another form.
      for(const q of data.questions) if(q.id && !existingIds.has(q.id)) return fail("Invalid question ID");
      const result=await db.transaction(async tx => {
        const usage=await lockedUsage(tx,form.ownerId);
        if(data.questions.length>usage.limits.questions)return {error:limitError("Questions",data.questions.length,usage.limits.questions)};
        await tx.update(forms).set({title:data.title,description:data.description,settings:data.settings,updatedAt:new Date()}).where(eq(forms.id,id));
        for(const q of current) if(!sentIds.has(q.id)) await tx.delete(questions).where(eq(questions.id,q.id));
        for(const q of data.questions) {
          const values={type:q.type,title:q.title,description:q.description,required:q.required,options:q.options,settings:q.settings,position:q.position,updatedAt:new Date()};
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
    if(body.status && body.status!==form.status)await audit(`form.${body.status}`,"member",form.ownerId,"form",id);
    const [updated]=await db.select().from(forms).where(eq(forms.id,id));
    const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));
    return NextResponse.json({form:updated,questions:qs});
  } catch(e){ return errorResponse(e); }
}
export async function DELETE(req:Request, ctx:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const id=await getId(ctx); if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    await audit("form.deleted","member",form.ownerId,"form",id,{title:form.title}); await db.delete(forms).where(eq(forms.id,id)); if(form.coverKey) await removeCover(form.coverKey).catch(()=>{}); return NextResponse.json({ok:true});
  } catch(e){ return errorResponse(e); }
}
