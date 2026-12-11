import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { managedTemplates } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { templateSchema } from "@/lib/template-validation";
import { uniqueTemplateSlug } from "@/lib/template-library";
import { audit } from "@/lib/audit";
import { fail,errorResponse,safeId } from "@/lib/api";
const getId=async(c:{params:Promise<{id:string}>})=>(await c.params).id;
export async function PATCH(req:Request,ctx:{params:Promise<{id:string}>}){
  const g=await adminGuard(req,true);if(g.error)return g.error;
  const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);
  try{
    const data=templateSchema.partial().parse(await req.json());
    if(!Object.keys(data).length)return fail("No changes");
    const [template]=await db.update(managedTemplates).set({...data,updatedAt:new Date()}).where(eq(managedTemplates.id,id)).returning();
    if(!template)return fail("Not found",404);
    await audit(data.status?`template.${data.status}`:"template.updated","admin",g.name,"template",id);
    return NextResponse.json({template});
  }catch(e){return errorResponse(e)}
}
export async function POST(req:Request,ctx:{params:Promise<{id:string}>}){
  const g=await adminGuard(req,true);if(g.error)return g.error;
  const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);
  try{
    const [original]=await db.select().from(managedTemplates).where(eq(managedTemplates.id,id));
    if(!original)return fail("Not found",404);
    const slug=await uniqueTemplateSlug(`${original.title} copy`);
    const [template]=await db.insert(managedTemplates).values({
      slug,
      title:`${original.title} (Copy)`,
      description:original.description,
      category:original.category,
      intendedUse:original.intendedUse,
      icon:original.icon,
      featured:false,
      useCount:0,
      questions:original.questions,
      settings:original.settings,
      requiredFeature:original.requiredFeature,
      status:"draft",
    }).returning();
    await audit("template.duplicated","admin",g.name,"template",template.id,{source:id});
    return NextResponse.json({template},{status:201});
  }catch(e){return errorResponse(e)}
}
export async function DELETE(req:Request,ctx:{params:Promise<{id:string}>}){
  const g=await adminGuard(req,true);if(g.error)return g.error;
  const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);
  try{
    const [template]=await db.select().from(managedTemplates).where(eq(managedTemplates.id,id));
    if(!template)return fail("Not found",404);
    await audit("template.deleted","admin",g.name,"template",id,{title:template.title});
    await db.delete(managedTemplates).where(eq(managedTemplates.id,id));
    return NextResponse.json({ok:true});
  }catch(e){return errorResponse(e)}
}
