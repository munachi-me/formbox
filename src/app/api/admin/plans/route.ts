import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { plans,users } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { fail,errorResponse } from "@/lib/api";
const keys=["forms","publishedForms","questions","monthlyResponses","storedResponses","fileQuestions","fileBytes","storageBytes","monthlyAiRequests"] as const;
const features=["basicAnalytics","csvExport","advancedAnalytics","removeBranding","customThemes","ai","teams"] as const;
const schema=z.object({id:z.enum(["free","pro","business"]),limits:z.object(Object.fromEntries(keys.map(k=>[k,z.number().int().min(0).max(1_000_000_000)])) as Record<typeof keys[number],z.ZodNumber>).partial().optional(),features:z.object(Object.fromEntries(features.map(k=>[k,z.boolean()])) as Record<typeof features[number],z.ZodBoolean>).partial().optional()}).refine(v=>v.limits||v.features);
export async function GET(req:Request){const g=await adminGuard(req);if(g.error)return g.error;try{return NextResponse.json({plans:await db.select().from(plans),accounts:await db.select({id:users.id,planId:users.planId}).from(users)})}catch(e){return errorResponse(e)}}
export async function PATCH(req:Request){const g=await adminGuard(req,true);if(g.error)return g.error;try{const data=schema.parse(await req.json());const [exists]=await db.select({id:plans.id}).from(plans).where(eq(plans.id,data.id));if(!exists)return fail("Plan not found",404);await db.transaction(async tx=>{const [plan]=await tx.select().from(plans).where(eq(plans.id,data.id)).for("update");await tx.update(plans).set({limits:{...plan.limits,...data.limits},features:{...plan.features,...data.features},updatedAt:new Date()}).where(eq(plans.id,data.id));await tx.insert((await import("@/db/schema")).auditEvents).values({eventType:"plan.entitlements_updated",actorType:"admin",actorId:g.name,targetType:"plan",targetId:data.id,metadata:{changes:JSON.stringify(data)}})});return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}}
