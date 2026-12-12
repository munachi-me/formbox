import { NextResponse } from "next/server";
import { z } from "zod";
import { ownedForm, fail, errorResponse, safeId, sameOrigin } from "@/lib/api";
import { integrationsConfigured } from "@/lib/env";
import { createIntegration, deliveryStats, listDeliveries, listIntegrations } from "@/lib/integrations";
import { audit } from "@/lib/audit";

const createSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("webhook"),
    name: z.string().trim().min(1).max(80).default("Response webhook"),
    url: z.string().trim().url("Enter a valid webhook URL").max(1000),
  }),
  z.object({
    type: z.literal("email"),
    name: z.string().trim().min(1).max(80).default("Email notifications"),
    recipients: z.array(z.string().trim().email("Enter valid recipient emails")).min(1).max(10),
  }),
]);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const [integrations, deliveries, stats] = await Promise.all([
      listIntegrations(id),
      listDeliveries(id),
      deliveryStats(id),
    ]);
    return NextResponse.json({
      integrations,
      deliveries,
      stats,
      emailConfigured: integrationsConfigured().email,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const { id } = await params;
  if (!safeId(id)) return fail("Not found", 404);
  try {
    const form = await ownedForm(id);
    if (!form) return fail("Not found", 404);
    const data = createSchema.parse(await req.json());
    const created = await createIntegration({
      formId: id,
      type: data.type,
      name: data.name,
      config: data.type === "webhook" ? { url: data.url } : { recipients: [...new Set(data.recipients.map((email) => email.toLowerCase()))] },
    });
    await audit("integration.created", "creator", form.ownerId, "form", id, { type: data.type });
    return NextResponse.json({
      integration: { ...created.integration, secretCiphertext: undefined, secretConfigured: Boolean(created.secret) },
      secret: created.secret,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && !("issues" in error)) return fail(error.message, 400);
    return errorResponse(error);
  }
}
