import { NextResponse } from "next/server";
import { adminSession,adminLogout } from "@/lib/admin-auth";
import { fail,sameOrigin } from "@/lib/api";
export async function POST(req:Request){if(!sameOrigin(req))return fail("Invalid origin",403);if(!await adminSession())return fail("Unauthorized",401);await adminLogout();return NextResponse.json({ok:true})}
