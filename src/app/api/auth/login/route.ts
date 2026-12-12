import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { createSession, verifyPassword } from "@/lib/auth";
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
  try {
    const data = loginSchema.parse(await req.json());
    const email = data.email.toLowerCase();
    const ipHash = hashRequestIp(requestIp(req));
    const emailHash = hashAuthEmail(email);
    const limit = await checkAuthRateLimit("login", ipHash, emailHash);
    if (limit.limited) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } }
      );
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const valid = Boolean(user && !user.suspendedAt && (await verifyPassword(data.password, user.passwordHash)));
    if (!valid || !user) {
      await recordAuthAttempt("login", ipHash, emailHash, false);
      await audit("creator.login_failed", "creator", user?.id ?? null, "session", null, { ipHash });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    await recordAuthAttempt("login", ipHash, emailHash, true);
    await createSession(user.id, user.sessionVersion, req);
    await audit("creator.login", "creator", user.id, "session", null);
    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email } },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
