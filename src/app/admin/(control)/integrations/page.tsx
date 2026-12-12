import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { formIntegrations, integrationDeliveries } from "@/db/schema";
import { deliveryStats } from "@/lib/integrations";
import { getEnv, integrationsConfigured } from "@/lib/env";
import { Badge, PageHeader, Panel, StatCard, Table, Td, Th, Tr } from "@/components/ui";
import {
  CheckCircle2,
  Cloud,
  Database,
  Fingerprint,
  Mail,
  Plug,
  Radio,
  ShieldCheck,
  Webhook,
} from "lucide-react";

export default async function Integrations() {
  const flags = integrationsConfigured();
  const env = getEnv();
  const [stats, failures] = await Promise.all([
    deliveryStats(),
    db
      .select({
        id: integrationDeliveries.id,
        status: integrationDeliveries.status,
        attempts: integrationDeliveries.attempts,
        lastError: integrationDeliveries.lastError,
        createdAt: integrationDeliveries.createdAt,
        name: formIntegrations.name,
        type: formIntegrations.type,
      })
      .from(integrationDeliveries)
      .innerJoin(formIntegrations, eq(formIntegrations.id, integrationDeliveries.integrationId))
      .where(eq(integrationDeliveries.status, "failed"))
      .orderBy(desc(integrationDeliveries.createdAt))
      .limit(8),
  ]);

  const services = [
    {
      key: "database",
      name: "Database",
      icon: Database,
      configured: flags.database,
      description: "PostgreSQL connection used for every account, form, response, and audit record.",
      env: ["DATABASE_URL", "DATABASE_URL_POOLED"],
      note: flags.database ? "Connection configured" : "Using the local development database",
    },
    {
      key: "authentication",
      name: "Session authentication",
      icon: Fingerprint,
      configured: flags.authentication,
      description: "Signs creator session cookies and invalidates them on password or access changes.",
      env: ["AUTH_SECRET"],
      note: flags.authentication ? "Signing key present" : "Development fallback key",
    },
    {
      key: "managedAuth",
      name: "Managed auth",
      icon: ShieldCheck,
      configured: flags.managedAuth,
      description: "Optional managed authentication provider for hosted deployments.",
      env: ["NEON_AUTH_BASE_URL"],
      note: flags.managedAuth ? "Provider configured" : "Optional — not configured",
    },
    {
      key: "objectStorage",
      name: "Object storage",
      icon: Cloud,
      configured: flags.objectStorage,
      description: "Private S3-compatible storage for cover images, with signed reads.",
      env: ["AWS_ENDPOINT_URL_S3", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_REGION", "S3_BUCKET"],
      note: flags.objectStorage ? `Bucket ${env.S3_BUCKET}` : "Covers disabled",
    },
    {
      key: "email",
      name: "Email notifications",
      icon: Mail,
      configured: flags.email,
      description: "Transactional response notifications delivered through Resend.",
      env: ["RESEND_API_KEY", "EMAIL_FROM"],
      note: flags.email ? "Provider configured" : "Optional — not configured",
    },
    {
      key: "realtime",
      name: "Realtime",
      icon: Radio,
      configured: flags.realtime,
      description: "Optional realtime channel for live response updates.",
      env: ["NEON_REALTIME_URL", "NEON_REALTIME_SECRET"],
      note: flags.realtime ? "Credentials configured" : "Optional — not configured",
    },
  ];

  const configuredCount = services.filter((s) => s.configured).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Integrations"
        title="Integrations"
        description="Service configuration detected at runtime. Secrets are never displayed."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <StatCard label="Configured services" value={configuredCount} icon={<Plug className="h-3.5 w-3.5" />} detail={`of ${services.length} detected`} tone="brand" />
        <StatCard label="Webhook deliveries" value={stats.total} icon={<Webhook className="h-3.5 w-3.5" />} detail={`${stats.last24h} in the last 24 hours`} />
        <StatCard label="Delivery failures" value={stats.failures} icon={<Plug className="h-3.5 w-3.5" />} detail={stats.failures ? "Review the failure log" : "No failed deliveries"} tone={stats.failures ? "brand" : "default"} />
        <StatCard label="Email provider" value={flags.email ? "On" : "Off"} icon={<Mail className="h-3.5 w-3.5" />} detail={flags.email ? "Notifications can be delivered" : "Email integrations will fail"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {services.map((service) => (
          <div key={service.key} className="rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                  <service.icon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[13px] font-semibold text-ink">{service.name}</h2>
                  <p className="mt-0.5 text-[11px] leading-5 text-muted">{service.description}</p>
                </div>
              </div>
              <Badge tone={service.configured ? "success" : "neutral"} dot>
                {service.configured ? "Configured" : "Off"}
              </Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {service.env.map((name) => (
                <code key={name} className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                  {name}
                </code>
              ))}
            </div>
            <p className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-faint">
              {service.configured ? <CheckCircle2 className="h-3 w-3 text-emerald-500" /> : null}
              {service.note}
            </p>
          </div>
        ))}
      </div>

      <Panel title="Delivery health" description="Recent webhook and email failures across all forms" flush>
        {failures.length ? (
          <Table minWidth="min-w-[680px]">
            <thead><tr><Th>Integration</Th><Th>Type</Th><Th>Attempts</Th><Th>Error</Th><Th align="right">When</Th></tr></thead>
            <tbody>
              {failures.map((failure) => (
                <Tr key={failure.id}>
                  <Td className="font-medium text-ink">{failure.name}</Td>
                  <Td className="text-muted">{failure.type}</Td>
                  <Td className="tabular-nums text-muted">{failure.attempts}</Td>
                  <Td className="max-w-[360px] truncate text-[11px] text-danger">{failure.lastError ?? "Unknown error"}</Td>
                  <Td align="right" className="whitespace-nowrap text-[11px] text-muted">{failure.createdAt.toLocaleString()}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="px-5 py-8 text-center text-[12px] text-muted">No failed deliveries recorded.</div>
        )}
      </Panel>

      <Panel title="Configuration policy" description="How FormBox handles service credentials">
        <ul className="space-y-2.5 text-[11.5px] leading-5 text-muted">
          <li>Secrets are read server-side only and are never sent to the browser or logged.</li>
          <li>Cover objects are private and served through authenticated, same-origin routes.</li>
          <li>Missing optional services degrade gracefully instead of breaking core form flows.</li>
          <li>Integration changes require a deployment restart; nothing here is editable at runtime.</li>
        </ul>
      </Panel>
    </div>
  );
}

export const metadata = { title: "Integrations" };
