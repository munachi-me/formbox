import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { responses } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";

/** Delete exactly one response from a form owned by the signed-in user. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; responseId: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id, responseId } = await params;
  if (!safeId(id) || !safeId(responseId)) return fail("Not found", 404);
  try {
    if (!(await ownedForm(id))) return fail("Not found", 404);
    const deleted = await db.delete(responses)
      .where(and(eq(responses.id, responseId), eq(responses.formId, id)))
      .returning();
    if (!deleted.length) return fail("Response not found", 404);
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
