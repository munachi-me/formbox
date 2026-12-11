import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { createSession, verifyPassword } from "@/lib/auth";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin",403);
  try {
    const data = loginSchema.parse(await req.json());
    const [user] = await db.select().from(users).where(eq(users.email, data.email.toLowerCase())).limit(1);
    if (!user || user.suspendedAt || !(await verifyPassword(data.password, user.passwordHash))) return fail("Invalid email or password",401);
    await createSession(user.id, user.sessionVersion, req);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch(e) { return errorResponse(e); }
}
