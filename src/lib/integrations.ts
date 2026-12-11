import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  formIntegrations,
  integrationDeliveries,
  type EmailIntegrationConfig,
  type Form,
  type FormIntegration,
  type WebhookIntegrationConfig,
} from "@/db/schema";
import { decryptSecret, encryptSecret, generateWebhookSecret } from "./crypto";
import { getEnv } from "./env";

export type SafeIntegration = Omit<FormIntegration, "secretCiphertext"> & {
  secretConfigured: boolean;
  lastDelivery?: { status: string; createdAt: Date; attempts: number; lastError: string | null } | null;
};

function isPrivateAddress(address: string) {
  if (address === "::1" || address === "0.0.0.0") return true;
  if (address.startsWith("10.") || address.startsWith("127.") || address.startsWith("169.254.")) return true;
  if (address.startsWith("192.168.")) return true;
  const match = address.match(/^172\.(\d+)\./);
  if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return true;
  if (address.startsWith("fc") || address.startsWith("fd") || address.startsWith("fe80:")) return true;
  return false;
}

export async function assertSafeWebhookUrl(raw: string) {
  const url = new URL(raw);
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("Webhook URL must use http or https");
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("Webhook URL must use HTTPS in production");
  if (url.username || url.password) throw new Error("Webhook URL cannot contain credentials");
  const host = url.hostname.toLowerCase();
  const development = process.env.NODE_ENV === "development";
  if (development && ["localhost", "127.0.0.1", "::1"].includes(host)) return;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) throw new Error("Webhook URL must be publicly reachable");
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error("Webhook URL must be publicly reachable");
    return;
  }
  const resolved = await lookup(host, { all: true, verbatim: true });
  if (!resolved.length || resolved.some((entry) => isPrivateAddress(entry.address))) throw new Error("Webhook URL must resolve to a public address");
}

export async function listIntegrations(formId: string): Promise<SafeIntegration[]> {
  const integrations = await db
    .select()
    .from(formIntegrations)
    .where(eq(formIntegrations.formId, formId))
    .orderBy(desc(formIntegrations.createdAt));
  if (!integrations.length) return [];
  const deliveries = await db
    .select()
    .from(integrationDeliveries)
    .where(inArray(integrationDeliveries.integrationId, integrations.map((integration) => integration.id)))
    .orderBy(desc(integrationDeliveries.createdAt));
  const lastByIntegration = new Map<string, (typeof deliveries)[number]>();
  for (const delivery of deliveries) {
    if (!lastByIntegration.has(delivery.integrationId)) lastByIntegration.set(delivery.integrationId, delivery);
  }
  return integrations.map(({ secretCiphertext, ...integration }) => {
    const last = lastByIntegration.get(integration.id);
    return {
      ...integration,
      secretConfigured: Boolean(secretCiphertext),
      lastDelivery: last
        ? { status: last.status, createdAt: last.createdAt, attempts: last.attempts, lastError: last.lastError }
        : null,
    };
  });
}

export async function createIntegration(input: {
  formId: string;
  type: "webhook" | "email";
  name: string;
  config: WebhookIntegrationConfig | EmailIntegrationConfig;
}) {
  if (input.type === "webhook") await assertSafeWebhookUrl((input.config as WebhookIntegrationConfig).url);
  const secret = input.type === "webhook" ? generateWebhookSecret() : null;
  const [created] = await db
    .insert(formIntegrations)
    .values({
      formId: input.formId,
      type: input.type,
      name: input.name,
      config: input.config,
      secretCiphertext: secret ? encryptSecret(secret) : null,
    })
    .returning();
  return { integration: created, secret };
}

export async function rotateIntegrationSecret(formId: string, integrationId: string) {
  const secret = generateWebhookSecret();
  const [updated] = await db
    .update(formIntegrations)
    .set({ secretCiphertext: encryptSecret(secret), updatedAt: new Date() })
    .where(and(eq(formIntegrations.id, integrationId), eq(formIntegrations.formId, formId), eq(formIntegrations.type, "webhook")))
    .returning();
  if (!updated) return null;
  return secret;
}

export async function listDeliveries(formId: string, limit = 50) {
  const rows = await db
    .select({
      id: integrationDeliveries.id,
      integrationId: integrationDeliveries.integrationId,
      responseId: integrationDeliveries.responseId,
      eventType: integrationDeliveries.eventType,
      status: integrationDeliveries.status,
      attempts: integrationDeliveries.attempts,
      responseStatus: integrationDeliveries.responseStatus,
      lastError: integrationDeliveries.lastError,
      createdAt: integrationDeliveries.createdAt,
      integrationName: formIntegrations.name,
      integrationType: formIntegrations.type,
    })
    .from(integrationDeliveries)
    .innerJoin(formIntegrations, eq(formIntegrations.id, integrationDeliveries.integrationId))
    .where(eq(formIntegrations.formId, formId))
    .orderBy(desc(integrationDeliveries.createdAt))
    .limit(Math.max(1, Math.min(200, limit)));
  return rows;
}

export async function deliveryStats(formId?: string) {
  const base = db
    .select({
      total: sql<number>`count(*)::int`,
      failures: sql<number>`count(*) filter (where ${integrationDeliveries.status} = 'failed')::int`,
      success: sql<number>`count(*) filter (where ${integrationDeliveries.status} = 'success')::int`,
      last24h: sql<number>`count(*) filter (where ${integrationDeliveries.createdAt} >= now() - interval '24 hours')::int`,
    })
    .from(integrationDeliveries);
  if (formId) {
    const [row] = await base
      .innerJoin(formIntegrations, eq(formIntegrations.id, integrationDeliveries.integrationId))
      .where(eq(formIntegrations.formId, formId));
    return row ?? { total: 0, failures: 0, success: 0, last24h: 0 };
  }
  const [row] = await base;
  return row ?? { total: 0, failures: 0, success: 0, last24h: 0 };
}

export interface DeliveryPayload {
  form: Pick<Form, "id" | "title" | "slug">;
  responseId: string;
  respondentEmail: string | null;
  answers: { questionId: string; title: string; type: string; value: unknown }[];
}

async function recordAttempt(integrationId: string, responseId: string, status: "pending" | "success" | "failed", attempts: number, responseStatus: number | null, error: string | null, deliveryId?: string) {
  if (deliveryId) {
    await db
      .update(integrationDeliveries)
      .set({ status, attempts, responseStatus, lastError: error, updatedAt: new Date() })
      .where(eq(integrationDeliveries.id, deliveryId));
    return deliveryId;
  }
  const [row] = await db
    .insert(integrationDeliveries)
    .values({ integrationId, responseId, status, attempts, responseStatus, lastError: error })
    .returning();
  return row.id;
}

async function deliverWebhook(integration: FormIntegration, payload: DeliveryPayload) {
  const deliveryId = await recordAttempt(integration.id, payload.responseId, "pending", 0, null, null);
  if (!integration.secretCiphertext) {
    await recordAttempt(integration.id, payload.responseId, "failed", 0, null, "Webhook secret is missing", deliveryId);
    return;
  }
  let secret: string;
  try {
    secret = decryptSecret(integration.secretCiphertext);
  } catch {
    await recordAttempt(integration.id, payload.responseId, "failed", 0, null, "Webhook secret could not be decrypted", deliveryId);
    return;
  }
  try {
    await assertSafeWebhookUrl((integration.config as WebhookIntegrationConfig).url);
  } catch (error) {
    await recordAttempt(integration.id, payload.responseId, "failed", 0, null, error instanceof Error ? error.message : "Webhook URL is not safe", deliveryId);
    return;
  }
  const body = JSON.stringify({
    event: "response.submitted",
    createdAt: new Date().toISOString(),
    form: { id: payload.form.id, title: payload.form.title, slug: payload.form.slug },
    response: {
      id: payload.responseId,
      respondentEmail: payload.respondentEmail,
      answers: payload.answers,
    },
  });
  const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  let lastError = "Delivery failed";
  let lastStatus: number | null = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch((integration.config as WebhookIntegrationConfig).url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "FormBox-Webhooks/1.0",
          "X-FormBox-Event": "response.submitted",
          "X-FormBox-Signature": signature,
        },
        body,
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      });
      lastStatus = response.status;
      if (response.ok) {
        await recordAttempt(integration.id, payload.responseId, "success", attempt, response.status, null, deliveryId);
        return;
      }
      lastError = `Endpoint returned HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message.slice(0, 500) : "Delivery failed";
    }
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
  }
  await recordAttempt(integration.id, payload.responseId, "failed", 3, lastStatus, lastError, deliveryId);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

async function deliverEmail(integration: FormIntegration, payload: DeliveryPayload) {
  const env = getEnv();
  const recipients = (integration.config as EmailIntegrationConfig).recipients ?? [];
  const deliveryId = await recordAttempt(integration.id, payload.responseId, "pending", 0, null, null);
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    await recordAttempt(integration.id, payload.responseId, "failed", 0, null, "Email provider is not configured", deliveryId);
    return;
  }
  if (!recipients.length) {
    await recordAttempt(integration.id, payload.responseId, "failed", 0, null, "No recipients configured", deliveryId);
    return;
  }
  const base = env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "";
  const link = base ? `${base}/dashboard/forms/${payload.form.id}/responses` : "";
  const rows = payload.answers
    .filter((answer) => answer.value !== null && answer.value !== "" && !(Array.isArray(answer.value) && answer.value.length === 0))
    .slice(0, 30)
    .map((answer) => `<tr><td style="padding:8px 0;color:#68716b;vertical-align:top">${escapeHtml(answer.title)}</td><td style="padding:8px 0;color:#111814">${escapeHtml(Array.isArray(answer.value) ? answer.value.join(", ") : typeof answer.value === "boolean" ? (answer.value ? "Yes" : "No") : String(answer.value))}</td></tr>`)
    .join("");
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111814"><h1 style="font-size:20px;margin:0 0 6px">New response for ${escapeHtml(payload.form.title)}</h1><p style="color:#68716b;margin:0 0 18px">${payload.respondentEmail ? `From ${escapeHtml(payload.respondentEmail)}` : "Anonymous response"}</p><table style="width:100%;border-collapse:collapse;font-size:13px">${rows}</table>${link ? `<p style="margin-top:24px"><a href="${escapeHtml(link)}" style="color:#0e7a5f">Open responses in FormBox</a></p>` : ""}<p style="margin-top:24px;color:#8b938d;font-size:11px">Sent by FormBox</p></div>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: recipients,
        subject: `New response: ${payload.form.title}`,
        html,
        ...(env.EMAIL_REPLY_TO ? { reply_to: env.EMAIL_REPLY_TO } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const text = (await response.text()).slice(0, 500);
      await recordAttempt(integration.id, payload.responseId, "failed", 1, response.status, `Email provider returned HTTP ${response.status}${text ? `: ${text}` : ""}`, deliveryId);
      return;
    }
    await recordAttempt(integration.id, payload.responseId, "success", 1, response.status, null, deliveryId);
  } catch (error) {
    await recordAttempt(integration.id, payload.responseId, "failed", 1, null, error instanceof Error ? error.message.slice(0, 500) : "Email delivery failed", deliveryId);
  }
}

export async function dispatchResponseIntegrations(payload: DeliveryPayload) {
  const integrations = await db
    .select()
    .from(formIntegrations)
    .where(and(eq(formIntegrations.formId, payload.form.id), eq(formIntegrations.enabled, true)));
  await Promise.allSettled(
    integrations.map((integration) => (integration.type === "webhook" ? deliverWebhook(integration, payload) : deliverEmail(integration, payload)))
  );
}
