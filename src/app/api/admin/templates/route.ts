import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { managedTemplates } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { templateSchema } from "@/lib/template-validation";
import { uniqueTemplateSlug } from "@/lib/template-library";
import { audit } from "@/lib/audit";
import { errorResponse } from "@/lib/api";

export async function POST(req:Request){
  const g=await adminGuard(req,true);if(g.error)return g.error;
  try{
    const data=templateSchema.parse(await req.json());
    const slug=await uniqueTemplateSlug(data.title);
    const [template]=await db.insert(managedTemplates).values({...data,slug}).returning();
    await audit("template.created","admin",g.name,"template",template.id);
    return NextResponse.json({template},{status:201});
  }catch(e){return errorResponse(e)}
}
