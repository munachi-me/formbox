import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { userSessions, users } from "@/db/schema";
import { createSession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { notifySecurity } from "@/lib/notifications";
import { accountPasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const data = accountPasswordSchema.parse(await req.json());
    if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
      return fail("Current password is incorrect", 400);
    }
    const passwordHash = await hashPassword(data.newPassword);
    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(users)
        .set({
          passwordHash,
          sessionVersion: sql`${users.sessionVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();
      if (!row) throw new Error("Account no longer exists");
      await tx.delete(userSessions).where(eq(userSessions.userId, user.id));
      return row;
    });
    await createSession(updated.id, updated.sessionVersion, req);
    await audit("creator.password_changed", "creator", user.id, "creator", user.id);
    await notifySecurity(user.id, "Password changed", "Your FormBox password was changed. If this was not you, contact support immediately.");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
