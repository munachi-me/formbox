import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { fail, sameOrigin } from "@/lib/api";
export async function POST(req: Request) { if (!sameOrigin(req)) return fail("Invalid origin",403); await destroySession(); return NextResponse.json({ ok: true }); }
