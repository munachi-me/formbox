import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { createSession, hashPassword } from "@/lib/auth";
import { platformValue } from "@/lib/platform";
import { audit } from "@/lib/audit";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
import {
  checkAuthRateLimit,
  hashAuthEmail,
  hashRequestIp,
  recordAuthAttempt,
  requestIp,
} from "@/lib/auth-rate-limit";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const ipHash = hashRequestIp(requestIp(req));
  try {
    if (!(await platformValue("registration_open", true))) return fail("Registration is currently closed", 403);
    const limit = await checkAuthRateLimit("register", ipHash);
    if (limit.limited) {
      return NextResponse.json(
        { error: "Too many accounts created from this network. Try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } }
      );
    }
    const data = registerSchema.parse(await req.json());
    const email = data.email.toLowerCase();
    const emailHash = hashAuthEmail(email);
    if ((await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)).length) {
      await recordAuthAttempt("register", ipHash, emailHash, false);
      return fail("An account with this email already exists", 409);
    }
    const [user] = await db
      .insert(users)
      .values({ name: data.name, email, passwordHash: await hashPassword(data.password) })
      .returning();
    await recordAuthAttempt("register", ipHash, emailHash, true);
    await audit("creator.registered", "creator", user.id, "creator", user.id, { ipHash });
    await createSession(user.id, user.sessionVersion, req);
    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email } },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (String(error).includes("unique")) return fail("An account with this email already exists", 409);
    return errorResponse(error);
  }
}
