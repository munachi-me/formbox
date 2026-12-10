import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fail } from "@/lib/api";
export async function GET() { const user = await getCurrentUser(); if (!user) return fail("Unauthorized",401); return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }); }
