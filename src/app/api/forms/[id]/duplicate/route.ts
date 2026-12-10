import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, questions } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { randomSlug, slugify } from "@/lib/utils";
export async function POST(req:Request, {params}:{params:Promise<{id:string}>}) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const {id}=await params; if(!safeId(id)) return fail("Not found",404);
  try { const original=await ownedForm(id); if(!original) return fail("Not found",404);
    const qs=await db.select().from(questions).where(eq(questions.formId,id));
    const [copy]=await db.insert(forms).values({ownerId:original.ownerId,title:`${original.title} (Copy)`,description:original.description,slug:`${slugify(original.title)||"form"}-${randomSlug()}`,status:"draft",settings:original.settings}).returning();
    if(qs.length) await db.insert(questions).values(qs.map(q=>({formId:copy.id,type:q.type,title:q.title,description:q.description,required:q.required,options:q.options,settings:q.settings,position:q.position})));
    return NextResponse.json({form:copy},{status:201});
  } catch(e){return errorResponse(e);}
}
