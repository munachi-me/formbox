import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { users,forms } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { audit } from "@/lib/audit";
import { fail,errorResponse,safeId } from "@/lib/api";
const patch=z.object({name:z.string().trim().min(2).max(80).optional(),email:z.string().email().max(160).optional(),suspended:z.boolean().optional()}).refine(v=>Object.keys(v).length>0);
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){const g=await adminGuard(req,true);if(g.error)return g.error;const {id}=await params;if(!safeId(id))return fail("Not found",404);try{const data=patch.parse(await req.json());const [member]=await db.select().from(users).where(eq(users.id,id)).limit(1);if(!member)return fail("Not found",404);
 const [updated]=await db.update(users).set({...data.name?{name:data.name}:{},...data.email?{email:data.email.toLowerCase()}:{},...data.suspended!==undefined?{suspendedAt:data.suspended?new Date():null}:{},updatedAt:new Date()}).where(eq(users.id,id)).returning();await audit(data.suspended!==undefined?data.suspended?"member.suspended":"member.reactivated":"member.updated","admin",g.name,"member",id);return NextResponse.json({member:{id:updated.id,name:updated.name,email:updated.email,suspendedAt:updated.suspendedAt}});
 }catch(e){if(String(e).includes("unique"))return fail("Email is already in use",409);return errorResponse(e)}}
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){const g=await adminGuard(req,true);if(g.error)return g.error;const {id}=await params;if(!safeId(id))return fail("Not found",404);try{const [member]=await db.select().from(users).where(eq(users.id,id)).limit(1);if(!member)return fail("Not found",404);const covers=await db.select({coverKey:forms.coverKey}).from(forms).where(eq(forms.ownerId,id));await audit("member.deleted","admin",g.name,"member",id,{email:member.email});await db.delete(users).where(eq(users.id,id));const {removeCover}=await import("@/lib/storage");for(const f of covers)if(f.coverKey)await removeCover(f.coverKey).catch(()=>{});return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}}
