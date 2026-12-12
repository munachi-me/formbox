import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms, users } from "@/db/schema";
import { destroySession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { removeAvatar, removeCover } from "@/lib/storage";
import { accountDeleteSchema } from "@/lib/validation";

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const data = accountDeleteSchema.parse(await req.json());
    if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
      return fail("Current password is incorrect", 400);
    }
    const covers = await db.select({ coverKey: forms.coverKey }).from(forms).where(eq(forms.ownerId, user.id));
    await audit("creator.deleted", "creator", user.id, "creator", user.id, { email: user.email });
    await db.delete(users).where(eq(users.id, user.id));
    for (const cover of covers) {
      if (cover.coverKey) await removeCover(cover.coverKey).catch(() => {});
    }
    if (user.avatarKey) await removeAvatar(user.avatarKey, user.id).catch(() => {});
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
