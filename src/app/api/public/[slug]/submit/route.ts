import { NextResponse } from "next/server";
import { eq, count, and, gte } from "drizzle-orm";
import { createHash } from "node:crypto";
import { db } from "@/db/client";
import { forms, questions, responses, answers } from "@/db/schema";
import { submitResponseSchema } from "@/lib/validation";
import { lockedUsage, limitError } from "@/lib/usage";
import { platformValue } from "@/lib/platform";
import { validateAnswer } from "@/lib/answers";
import { notifyNewResponse, notifyUsageThresholds } from "@/lib/notifications";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function POST(req:Request, {params}:{params:Promise<{slug:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  try {
    const {slug}=await params;
    if(await platformValue("maintenance_mode",false))return fail("FormBox is temporarily unavailable",503);
    const [form]=await db.select().from(forms).where(eq(forms.slug,slug)).limit(1);
    if(!form || form.status!=="published") return fail("Form not found",404);
    if(form.settings.closed) return fail("This form is closed",403);
    const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipHash=createHash("sha256").update(`${ip}:${slug}:${process.env.AUTH_SECRET??"local"}`).digest("hex");
    // DB-backed rate limit; per IP hash per form, no ephemeral server memory.
    const [recent]=await db.select({n:count()}).from(responses).where(and(eq(responses.formId,form.id),eq(responses.ipHash,ipHash),gte(responses.submittedAt,new Date(Date.now()-60_000))));
    if(Number(recent?.n??0)>=5) return fail("Too many submissions. Please wait a minute.",429);
    if(!form.settings.allowMultipleSubmissions){
      const [prior]=await db.select({id:responses.id}).from(responses).where(and(eq(responses.formId,form.id),eq(responses.ipHash,ipHash))).limit(1);
      if(prior) return fail("You have already submitted this form",409);
    }
    const data=submitResponseSchema.parse(await req.json());
    if(form.settings.collectEmail && !data.respondentEmail) return fail("Email address is required");
    const qs=await db.select().from(questions).where(eq(questions.formId,form.id));
    const ids=new Set(qs.map(q=>q.id));
    if(data.answers.some(a=>!ids.has(a.questionId)) || new Set(data.answers.map(a=>a.questionId)).size!==data.answers.length) return fail("Invalid answers");
    const answerMap=new Map(data.answers.map(a=>[a.questionId,a.value]));
    for(const q of qs){ const error=validateAnswer(q,answerMap.get(q.id)??null); if(error) return fail(error); }
    // Transaction protects response limits against concurrent submissions on
    // single-node PostgreSQL; serialized via form row lock on hosted PG.
    const result=await db.transaction(async tx=>{
      const usage=await lockedUsage(tx,form.ownerId);
      const [locked]=await tx.select().from(forms).where(eq(forms.id,form.id)).for("update");
      if(!locked || locked.status!=="published" || locked.settings.closed) return {error:"Form is no longer available",code:403};
      if(usage.monthly>=usage.limits.monthlyResponses)return {error:limitError("Monthly responses",usage.monthly,usage.limits.monthlyResponses),code:403};
      if(usage.total>=usage.limits.storedResponses)return {error:limitError("Stored responses",usage.total,usage.limits.storedResponses),code:403};
      if(locked.settings.responseLimit){
        const [total]=await tx.select({n:count()}).from(responses).where(eq(responses.formId,form.id));
        if(Number(total?.n??0)>=locked.settings.responseLimit) return {error:"This form has reached its response limit",code:403};
      }
      if(!locked.settings.allowMultipleSubmissions){
        const [prior]=await tx.select({id:responses.id}).from(responses).where(and(eq(responses.formId,form.id),eq(responses.ipHash,ipHash))).limit(1);
        if(prior) return {error:"You have already submitted this form",code:409};
      }
      const [response]=await tx.insert(responses).values({formId:form.id,respondentEmail:data.respondentEmail||null,ipHash}).returning();
      if(qs.length) await tx.insert(answers).values(qs.map(q=>({responseId:response.id,questionId:q.id,questionSnapshot:{title:q.title,type:q.type,required:q.required},answerValue:answerMap.get(q.id)??null})));
      await tx.insert((await import("@/db/schema")).auditEvents).values({eventType:"response.submitted",actorType:"respondent",targetType:"response",targetId:response.id,metadata:{formId:form.id}});
      return {ok:true,responseId:response.id};
    });
    if("error" in result) return fail(result.error!,result.code);
    await Promise.allSettled([
      notifyNewResponse({
        ownerId: form.ownerId,
        formId: form.id,
        formTitle: form.title,
        responseId: result.responseId,
        respondentEmail: data.respondentEmail || null,
      }),
      notifyUsageThresholds(form.ownerId),
    ]);
    return NextResponse.json({ok:true,message:form.settings.confirmationMessage},{status:201});
  } catch(e){ return errorResponse(e); }
}
