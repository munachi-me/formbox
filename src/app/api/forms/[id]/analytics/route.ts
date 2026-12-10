import { NextResponse } from "next/server";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { responses, answers, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId } from "@/lib/api";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params; if(!safeId(id)) return fail("Not found",404);
  try {const form=await ownedForm(id);if(!form) return fail("Not found",404);
    const rs=await db.select().from(responses).where(eq(responses.formId,id)).orderBy(asc(responses.submittedAt));
    const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));
    const allAnswers=await db.select().from(answers);
    const responseIds=new Set(rs.map(r=>r.id));const as=allAnswers.filter(a=>responseIds.has(a.responseId));
    const daily=new Map<string,number>();for(const r of rs){const day=r.submittedAt.toISOString().slice(0,10);daily.set(day,(daily.get(day)??0)+1);}
    const trends=[...daily.entries()].map(([date,count])=>({date,count}));
    const insights=qs.map(q=>{
      const vals=as.filter(a=>a.questionId===q.id && a.answerValue!==null && a.answerValue!=="").map(a=>a.answerValue);
      const distributions=new Map<string,number>();let sum=0,numeric=0;
      for(const v of vals){if(typeof v==="number"){sum+=v;numeric++;}if(Array.isArray(v)){for(const item of v)distributions.set(item,(distributions.get(item)??0)+1);}else if(typeof v==="string"||typeof v==="boolean") {const key=typeof v==="boolean"?(v?"Yes":"No"):v;distributions.set(key,(distributions.get(key)??0)+1);}}
      return {id:q.id,title:q.title,type:q.type,answered:vals.length,average:numeric?Math.round(sum/numeric*10)/10:null,distribution:[...distributions.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name,value])=>({name,value}))};
    });
    return NextResponse.json({form,total:rs.length,trends,insights});
  }catch(e){return errorResponse(e);}
}
