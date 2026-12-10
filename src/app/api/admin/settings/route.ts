import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { platformSettings } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { errorResponse } from "@/lib/api";
const schema=z.object({registration_open:z.boolean(),maintenance_mode:z.boolean(),max_cover_bytes:z.number().int().min(1024).max(4*1024*1024)});
export async function PATCH(req:Request){const g=await adminGuard(req,true);if(g.error)return g.error;try{const data=schema.parse(await req.json());await db.transaction(async tx=>{for(const [key,value] of Object.entries(data))await tx.insert(platformSettings).values({key,value}).onConflictDoUpdate({target:platformSettings.key,set:{value,updatedAt:new Date()}});await tx.insert((await import("@/db/schema")).auditEvents).values({eventType:"platform.settings_updated",actorType:"admin",actorId:g.name,targetType:"settings",metadata:{keys:Object.keys(data).join(",")}})});return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}}
