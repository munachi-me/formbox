import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { createSession, hashPassword } from "@/lib/auth";
import { platformValue } from "@/lib/platform";
import { audit } from "@/lib/audit";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  try {
    if (!await platformValue("registration_open",true)) return fail("Registration is currently closed",403);
    const data = registerSchema.parse(await req.json());
    const email = data.email.toLowerCase();
    if ((await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)).length) return fail("An account with this email already exists", 409);
    const [user] = await db.insert(users).values({ name: data.name, email, passwordHash: await hashPassword(data.password) }).returning();
    await audit("member.registered","member",user.id,"member",user.id);
    await createSession(user.id, user.sessionVersion, req);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  } catch(e) { if (String(e).includes("unique")) return fail("An account with this email already exists",409); return errorResponse(e); }
}
