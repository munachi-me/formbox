import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { audit } from "@/lib/audit";
import { removeCover } from "@/lib/storage";
import { fail,errorResponse,safeId } from "@/lib/api";
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){const g=await adminGuard(req,true);if(g.error)return g.error;const {id}=await params;if(!safeId(id))return fail("Not found",404);try{const [form]=await db.select().from(forms).where(eq(forms.id,id));if(!form?.coverKey)return fail("File not found",404);await removeCover(form.coverKey);await db.update(forms).set({coverKey:null,coverMime:null,coverSize:null,updatedAt:new Date()}).where(eq(forms.id,id));await audit("storage.cover_deleted","admin",g.name,"form",id);return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}}
