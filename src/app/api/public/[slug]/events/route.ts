import { NextResponse } from "next/server";
import { and, count, eq, gte } from "drizzle-orm";
import { createHash } from "node:crypto";
import { db } from "@/db/client";
import { formEvents, forms } from "@/db/schema";
import { formEventSchema } from "@/lib/validation";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
import { platformValue } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  try {
    if (await platformValue("maintenance_mode", false)) return fail("FormBox is temporarily unavailable", 503);
    const { slug } = await params;
    const [form] = await db.select({ id: forms.id, status: forms.status }).from(forms).where(eq(forms.slug, slug)).limit(1);
    if (!form || form.status !== "published") return fail("Form not found", 404);
    const data = formEventSchema.parse(await req.json());
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipHash = createHash("sha256").update(`${ip}:${slug}:${process.env.AUTH_SECRET ?? "local"}`).digest("hex");
    const [recent] = await db
      .select({ n: count() })
      .from(formEvents)
      .where(and(eq(formEvents.formId, form.id), eq(formEvents.ipHash, ipHash), gte(formEvents.createdAt, new Date(Date.now() - 60_000))));
    if (Number(recent?.n ?? 0) >= 60) return fail("Too many events. Please wait a minute.", 429);
    await db.insert(formEvents).values({ formId: form.id, visitorId: data.visitorId, eventType: data.eventType, ipHash });
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
