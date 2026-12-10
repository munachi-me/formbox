import { NextResponse } from "next/server";
import { eq, desc, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { responses, answers } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId } from "@/lib/api";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params; if(!safeId(id)) return fail("Not found",404);
  try { const form=await ownedForm(id); if(!form) return fail("Not found",404);
    const url=new URL(req.url); const page=Math.max(1,Math.min(10000,Number(url.searchParams.get("page"))||1));
    const sort=url.searchParams.get("sort")==="oldest"?"oldest":"newest";
    const all=await db.select().from(responses).where(eq(responses.formId,id)).orderBy(sort==="oldest"?asc(responses.submittedAt):desc(responses.submittedAt));
    const search=(url.searchParams.get("search")||"").toLowerCase();
    const matching=search?all.filter(r=>r.id.toLowerCase().includes(search)||r.respondentEmail?.toLowerCase().includes(search)):all;
    const paged=matching.slice((page-1)*20,page*20);
    const as=paged.length?await db.select().from(answers):[];
    return NextResponse.json({form, responses:paged.map(r=>({...r,answers:as.filter(a=>a.responseId===r.id)})),total:matching.length,page,pages:Math.max(1,Math.ceil(matching.length/20))});
  } catch(e){return errorResponse(e);}
}
