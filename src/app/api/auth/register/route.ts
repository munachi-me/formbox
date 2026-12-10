import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { createSession, hashPassword } from "@/lib/auth";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  try {
    const data = registerSchema.parse(await req.json());
    const email = data.email.toLowerCase();
    if ((await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)).length) return fail("An account with this email already exists", 409);
    const [user] = await db.insert(users).values({ name: data.name, email, passwordHash: await hashPassword(data.password) }).returning();
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  } catch(e) { if (String(e).includes("unique")) return fail("An account with this email already exists",409); return errorResponse(e); }
}
