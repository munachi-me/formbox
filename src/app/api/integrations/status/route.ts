import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getCurrentUser } from "@/lib/auth";
import { getEnv, integrationsConfigured } from "@/lib/env";
import { storageHealth } from "@/lib/storage";
import { fail } from "@/lib/api";

/** Local developer diagnostic only; never exposes secrets, endpoints or IDs. */
export async function GET(){
 if(process.env.NODE_ENV!=="development")return fail("Not found",404);
 if(!await getCurrentUser())return fail("Unauthorized",401);
 const configured=integrationsConfigured(),env=getEnv();
 const check=async(fn:()=>Promise<unknown>):Promise<"operational"|"unavailable">=>{try{await fn();return "operational"}catch{return "unavailable"}};
 const [database,objectStorage,aiGateway]=await Promise.all([
  check(()=>db.execute(sql`select 1`)),
  configured.objectStorage?check(storageHealth):Promise.resolve("unconfigured" as const),
  configured.aiGateway?check(async()=>{const r=await fetch(`${env.NEON_AI_GATEWAY_BASE_URL}/v1/models`,{headers:{Authorization:`Bearer ${env.NEON_AI_GATEWAY_TOKEN}`},signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error("Gateway unavailable")}):Promise.resolve("unconfigured" as const),
 ]);
 return NextResponse.json({database:{configured:configured.database,status:database},authentication:{configured:true,status:"operational",provider:"FormBox sessions"},managedAuth:{configured:configured.managedAuth,status:configured.managedAuth?"not integrated":"unconfigured"},objectStorage:{configured:configured.objectStorage,status:objectStorage},aiGateway:{configured:configured.aiGateway,status:aiGateway},realtime:{configured:configured.realtime,status:configured.realtime?"not integrated":"unconfigured"},functions:{configured:false,status:"not deployed"}},{headers:{"Cache-Control":"no-store"}});
}
