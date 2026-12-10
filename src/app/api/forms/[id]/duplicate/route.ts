import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { lockedUsage, limitError } from "@/lib/usage";
import { randomSlug, slugify } from "@/lib/utils";
export async function POST(req:Request, {params}:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const {id}=await params; if(!safeId(id)) return fail("Not found",404);
  try { const original=await ownedForm(id); if(!original) return fail("Not found",404);
    const qs=await db.select().from(questions).where(eq(questions.formId,id));
    const result=await db.transaction(async tx=>{
      const usage=await lockedUsage(tx,original.ownerId);
      if(usage.forms>=usage.limits.forms)return {error:limitError("Forms",usage.forms,usage.limits.forms)};
      if(qs.length>usage.limits.questions)return {error:limitError("Questions",qs.length,usage.limits.questions)};
      const [copy]=await tx.insert(forms).values({ownerId:original.ownerId,title:`${original.title} (Copy)`,description:original.description,slug:`${slugify(original.title)||"form"}-${randomSlug()}`,status:"draft",settings:original.settings}).returning();
      if(qs.length) await tx.insert(questions).values(qs.map(q=>({formId:copy.id,type:q.type,title:q.title,description:q.description,required:q.required,options:q.options,settings:q.settings,position:q.position})));
      return {copy};
    });if("error" in result)return fail(result.error!,403);const copy=result.copy!;
    return NextResponse.json({form:copy},{status:201});
  } catch(e){return errorResponse(e);}
}
