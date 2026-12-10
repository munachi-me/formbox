import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { responses, answers, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId } from "@/lib/api";
import { usageFor } from "@/lib/usage";
import { csvEscape, displayAnswer } from "@/lib/answers";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params; if(!safeId(id)) return fail("Not found",404);
  try {const form=await ownedForm(id); if(!form) return fail("Not found",404);
    if(!(await usageFor(form.ownerId)).features.csvExport)return fail("CSV export is unavailable on your plan",403);
    const rs=await db.select().from(responses).where(eq(responses.formId,id)).orderBy(asc(responses.submittedAt));
    const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));
    const as=await db.select().from(answers);
    const formAnswers=as.filter(a=>rs.some(r=>r.id===a.responseId));
    const columns=[...qs.map(q=>({id:q.id,title:q.title})),...formAnswers.filter(a=>a.questionId===null).reduce<{id:string;title:string}[]>((acc,a)=>{const key=a.questionSnapshot.title;if(!acc.some(c=>c.title===key)) acc.push({id:key,title:key});return acc;},[])];
    const header=["Response ID","Submitted At","Respondent Email",...columns.map(c=>c.title)].map(csvEscape).join(",");
    const lines=rs.map(r=>[r.id,r.submittedAt.toISOString(),r.respondentEmail??"",...columns.map(c=>{const a=formAnswers.find(a=>a.responseId===r.id && (a.questionId===c.id || (!a.questionId&&a.questionSnapshot.title===c.title)));return a?displayAnswer(a.answerValue):"";})].map(csvEscape).join(","));
    const csv="\uFEFF"+[header,...lines].join("\r\n");
    return new Response(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="${form.slug}-responses.csv"`,"Cache-Control":"private, no-store"}});
  }catch(e){return errorResponse(e);}
}
