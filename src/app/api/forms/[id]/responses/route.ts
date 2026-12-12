import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { responses } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { queryResponses, type ResponseRange, type ResponseSort } from "@/lib/responses";
import { audit } from "@/lib/audit";

const bulkDeleteSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(100) });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const url = new URL(req.url);
    const result = await queryResponses({
      formId: id,
      page: Number(url.searchParams.get("page")) || 1,
      pageSize: Number(url.searchParams.get("pageSize")) || 20,
      search: url.searchParams.get("search") ?? "",
      sort: (url.searchParams.get("sort") as ResponseSort) || "newest",
      range: (url.searchParams.get("range") as ResponseRange) || "all",
      timeZone: url.searchParams.get("tz") ?? "UTC",
    });
    return NextResponse.json({ form, ...result }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const { ids } = bulkDeleteSchema.parse(await req.json());
    const deleted = await db
      .delete(responses)
      .where(and(eq(responses.formId, id), inArray(responses.id, ids)))
      .returning();
    await audit("responses.bulk_deleted", "creator", form.ownerId, "form", id, { count: deleted.length });
    return NextResponse.json({ ok: true, deleted: deleted.length });
  } catch (error) {
    return errorResponse(error);
  }
}
