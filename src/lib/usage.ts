import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { users, plans, forms, responses } from "@/db/schema";

export function monthStart(date=new Date()){return new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1));}
export function nextMonth(date=new Date()){return new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1));}
export async function usageFor(userId:string){
 const [user]=await db.select({planId:users.planId}).from(users).where(eq(users.id,userId)).limit(1);
 if(!user) throw new Error("Account not found");
 const [plan]=await db.select().from(plans).where(eq(plans.id,user.planId)).limit(1);
 if(!plan) throw new Error("Account plan not configured");
 const [f]=await db.select({total:sql<number>`count(*)::int`,published:sql<number>`count(*) filter (where ${forms.status}='published')::int`,storage:sql<number>`coalesce(sum(${forms.coverSize}),0)::bigint`}).from(forms).where(eq(forms.ownerId,userId));
 const [r]=await db.select({total:sql<number>`count(*)::int`,monthly:sql<number>`count(*) filter (where ${responses.submittedAt} >= ${monthStart().toISOString()}::timestamptz and ${responses.submittedAt} < ${nextMonth().toISOString()}::timestamptz)::int`}).from(responses).innerJoin(forms,eq(forms.id,responses.formId)).where(eq(forms.ownerId,userId));
 return {plan:user.planId,limits:plan.limits,features:plan.features,usage:{forms:f.total,publishedForms:f.published,monthlyResponses:r.monthly,storedResponses:r.total,storageBytes:Number(f.storage)}};
}
// These queries run *inside* the owner's transaction after SELECT users FOR UPDATE.
// Every write that consumes an entitlement must take the same account lock.
export async function lockedUsage(tx:Parameters<Parameters<typeof db.transaction>[0]>[0], ownerId:string){
 const [account]=await tx.select({planId:users.planId}).from(users).where(eq(users.id,ownerId)).for("update");
 if(!account) throw new Error("Account not found");
 const [plan]=await tx.select({limits:plans.limits,features:plans.features}).from(plans).where(eq(plans.id,account.planId));
 if(!plan) throw new Error("Account plan not configured");
 const [f]=await tx.select({total:sql<number>`count(*)::int`,published:sql<number>`count(*) filter (where ${forms.status} = 'published')::int`}).from(forms).where(eq(forms.ownerId,ownerId));
 const [r]=await tx.select({total:sql<number>`count(*)::int`,monthly:sql<number>`count(*) filter (where ${responses.submittedAt} >= ${monthStart().toISOString()}::timestamptz and ${responses.submittedAt} < ${nextMonth().toISOString()}::timestamptz)::int`}).from(responses).innerJoin(forms,eq(forms.id,responses.formId)).where(eq(forms.ownerId,ownerId));
 return {limits:plan.limits,features:plan.features,forms:f.total,published:f.published,monthly:r.monthly,total:r.total};
}
export function limitError(label:string,current:number,limit:number){return `${label} limit reached (${current}/${limit}). See /pricing for available plans; subscriptions are coming soon.`;}
