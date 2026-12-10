import { NextResponse } from "next/server";
import { z } from "zod";
import { adminLogin,adminConfigured } from "@/lib/admin-auth";
import { fail,sameOrigin,errorResponse } from "@/lib/api";
import { audit } from "@/lib/audit";
const schema=z.object({username:z.string().min(1).max(100),password:z.string().min(1).max(256)});
export async function POST(req:Request){if(!sameOrigin(req))return fail("Invalid origin",403);if(!adminConfigured())return fail("Admin login is not configured",503);
 try{const data=schema.parse(await req.json());const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()??"unknown";const result=await adminLogin(data.username,data.password,ip);if(!result.ok)return fail(result.code===429?"Too many attempts. Try again later.":"Invalid credentials",result.code);await audit("admin.login","admin",data.username,"session",null);return NextResponse.json({ok:true})}catch(e){return errorResponse(e)}
}
