import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { formIntegrations } from "@/db/schema";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { assertSafeWebhookUrl, rotateIntegrationSecret } from "@/lib/integrations";
import { audit } from "@/lib/audit";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  enabled: z.boolean().optional(),
  url: z.string().trim().url().max(1000).optional(),
  recipients: z.array(z.string().trim().email()).min(1).max(10).optional(),
  rotateSecret: z.literal(true).optional(),
}).refine((value) => Object.keys(value).length > 0);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; integrationId: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id, integrationId } = await params;
  if (!safeId(id) || !safeId(integrationId)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const [integration] = await db.select().from(formIntegrations).where(and(eq(formIntegrations.id, integrationId), eq(formIntegrations.formId, id))).limit(1);
    if (!integration) return fail("Integration not found", 404);
    const data = patchSchema.parse(await req.json());
    let secret: string | null = null;
    if (data.rotateSecret && integration.type === "webhook") {
      secret = await rotateIntegrationSecret(id, integrationId);
      if (!secret) return fail("Integration not found", 404);
    }
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (data.name) patch.name = data.name;
    if (data.enabled !== undefined) patch.enabled = data.enabled;
    if (integration.type === "webhook" && data.url) {
      await assertSafeWebhookUrl(data.url);
      patch.config = { url: data.url };
    }
    if (integration.type === "email" && data.recipients) patch.config = { recipients: [...new Set(data.recipients.map((email) => email.toLowerCase()))] };
    const [updated] = await db.update(formIntegrations).set(patch).where(eq(formIntegrations.id, integrationId)).returning();
    await audit("integration.updated", "creator", form.ownerId, "form", id, { type: integration.type });
    return NextResponse.json({ integration: { ...updated, secretCiphertext: undefined, secretConfigured: Boolean(updated.secretCiphertext) }, secret });
  } catch (error) {
    if (error instanceof Error && !("issues" in error)) return fail(error.message, 400);
    return errorResponse(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; integrationId: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id, integrationId } = await params;
  if (!safeId(id) || !safeId(integrationId)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const deleted = await db.delete(formIntegrations).where(and(eq(formIntegrations.id, integrationId), eq(formIntegrations.formId, id))).returning();
    if (!deleted.length) return fail("Integration not found", 404);
    await audit("integration.deleted", "creator", form.ownerId, "form", id, { type: deleted[0].type });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
