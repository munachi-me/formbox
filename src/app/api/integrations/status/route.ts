import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { getCurrentUser } from "@/lib/auth";
import { integrationsConfigured } from "@/lib/env";
import { storageHealth } from "@/lib/storage";
import { fail } from "@/lib/api";

/** Local developer diagnostic only; never exposes secrets, endpoints or IDs. */
export async function GET(){
 if(process.env.NODE_ENV!=="development")return fail("Not found",404);
 if(!await getCurrentUser())return fail("Unauthorized",401);
 const configured=integrationsConfigured();
 const check=async(fn:()=>Promise<unknown>):Promise<"operational"|"unavailable">=>{try{await fn();return "operational"}catch{return "unavailable"}};
 const [database,objectStorage]=await Promise.all([
  check(()=>db.execute(sql`select 1`)),
  configured.objectStorage?check(storageHealth):Promise.resolve("unconfigured" as const),
 ]);
 return NextResponse.json({database:{configured:configured.database,status:database},authentication:{configured:true,status:"operational",provider:"FormBox sessions"},managedAuth:{configured:configured.managedAuth,status:configured.managedAuth?"not integrated":"unconfigured"},objectStorage:{configured:configured.objectStorage,status:objectStorage},realtime:{configured:configured.realtime,status:configured.realtime?"not integrated":"unconfigured"},functions:{configured:false,status:"not deployed"}},{headers:{"Cache-Control":"no-store"}});
}
