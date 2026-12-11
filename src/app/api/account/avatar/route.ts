import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { integrationsConfigured } from "@/lib/env";
import { AVATAR_TYPES, MAX_AVATAR_SIZE } from "@/lib/avatar";
import { readAvatar, removeAvatar, saveAvatar } from "@/lib/storage";

const MAX_REQUEST_BYTES = MAX_AVATAR_SIZE + 128 * 1024;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (!user.avatarKey) return fail("Profile image not found", 404);
  if (!integrationsConfigured().objectStorage) return fail("Image storage is unavailable", 503);
  try {
    const image = await readAvatar(user.avatarKey, user.id);
    if (!image.Body) return fail("Profile image not found", 404);
    return new Response(Buffer.from(await image.Body.transformToByteArray()), {
      headers: {
        "Content-Type": user.avatarMime ?? "image/jpeg",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  if (!integrationsConfigured().objectStorage) {
    return fail("Profile image storage is not configured. Your other profile settings still work.", 503);
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_REQUEST_BYTES) {
    return fail("Profile images must be 2 MB or smaller", 413);
  }
  let nextKey: string | null = null;
  try {
    const payload = await req.formData();
    const file = payload.get("file");
    if (!(file instanceof File)) return fail("Choose a JPEG, PNG, or WebP image", 400);
    if (!AVATAR_TYPES[file.type]) return fail("Choose a JPEG, PNG, or WebP image", 415);
    if (!file.size || file.size > MAX_AVATAR_SIZE) return fail("Profile images must be 2 MB or smaller", 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    nextKey = await saveAvatar(user.id, bytes, file.type);
    const [updated] = await db
      .update(users)
      .set({
        avatarKey: nextKey,
        avatarMime: file.type,
        avatarSize: bytes.length,
        avatarUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();
    if (!updated) {
      await removeAvatar(nextKey, user.id).catch(() => {});
      return fail("Account no longer exists", 404);
    }
    if (user.avatarKey) await removeAvatar(user.avatarKey, user.id).catch(() => {});
    return NextResponse.json({ ok: true, avatarUrl: `/api/account/avatar?v=${Date.now()}` });
  } catch (error) {
    if (nextKey) await removeAvatar(nextKey, user.id).catch(() => {});
    if (error instanceof Error && /JPEG|PNG|WebP|2 MB/.test(error.message)) return fail(error.message, 422);
    return errorResponse(error);
  }
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const [updated] = await db
      .update(users)
      .set({ avatarKey: null, avatarMime: null, avatarSize: null, avatarUpdatedAt: null, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();
    if (!updated) return fail("Account no longer exists", 404);
    if (user.avatarKey) await removeAvatar(user.avatarKey, user.id).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
