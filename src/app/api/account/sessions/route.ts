import { NextResponse } from "next/server";
import {
  getSessionAccess,
  listUserSessions,
  revokeOtherUserSessions,
  revokeUserSession,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { notifySecurity } from "@/lib/notifications";
import { sessionRevokeSchema } from "@/lib/validation";

export async function GET() {
  const access = await getSessionAccess();
  if (!access) return fail("Unauthorized", 401);
  try {
    const sessions = await listUserSessions(access.user.id);
    return NextResponse.json(
      { sessions, currentSessionId: access.sessionId },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const access = await getSessionAccess();
  if (!access) return fail("Unauthorized", 401);
  if (!access.sessionId) return fail("Sign out and back in to manage tracked sessions.", 400);
  try {
    const data = sessionRevokeSchema.parse(await req.json());
    if (data.all) {
      const count = await revokeOtherUserSessions(access.user.id, access.sessionId);
      await audit("creator.sessions_revoked", "creator", access.user.id, "session", null, { count });
      await notifySecurity(access.user.id, "Other sessions signed out", `${count} other session${count === 1 ? "" : "s"} were signed out.`);
      return NextResponse.json({ ok: true, count });
    }
    if (data.sessionId === access.sessionId) {
      return fail("Use sign out to end the current session.", 422);
    }
    const revoked = await revokeUserSession(access.user.id, data.sessionId!);
    if (!revoked) return fail("Session not found", 404);
    await audit("creator.session_revoked", "creator", access.user.id, "session", data.sessionId!);
    await notifySecurity(access.user.id, "Session signed out", "A signed-in session was revoked from your account.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
