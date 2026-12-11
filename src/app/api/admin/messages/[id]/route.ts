import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { adminGuard } from "@/lib/admin-api";
import { audit } from "@/lib/audit";
import { fail, errorResponse, safeId } from "@/lib/api";

const getId = async (ctx: { params: Promise<{ id: string }> }) => (await ctx.params).id;

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminGuard(req, true); if (g.error) return g.error;
  const id = await getId(ctx); if (!safeId(id)) return fail("Not found", 404);
  try {
    const body = await req.json().catch(() => ({}));
    const status = body.status;
    if (!["new", "read", "archived"].includes(status)) return fail("Invalid status");
    const [message] = await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, id)).returning();
    if (!message) return fail("Not found", 404);
    await audit("contact.status", "admin", g.name, "contact_message", id, { status });
    return NextResponse.json({ message });
  } catch (e) { return errorResponse(e); }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminGuard(req, true); if (g.error) return g.error;
  const id = await getId(ctx); if (!safeId(id)) return fail("Not found", 404);
  try {
    const [message] = await db.delete(contactMessages).where(eq(contactMessages.id, id)).returning();
    if (!message) return fail("Not found", 404);
    await audit("contact.deleted", "admin", g.name, "contact_message", id, { subject: message.subject });
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}
