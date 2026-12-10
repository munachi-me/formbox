import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { responses } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { audit } from "@/lib/audit";
import { fail,errorResponse,safeId } from "@/lib/api";
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){const g=await adminGuard(req,true);if(g.error)return g.error;const {id}=await params;if(!safeId(id))return fail("Not found",404);try{const [response]=await db.select().from(responses).where(eq(responses.id,id));if(!response)return fail("Not found",404);await audit("response.deleted","admin",g.name,"response",id,{formId:response.formId});await db.delete(responses).where(eq(responses.id,id));return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}}
