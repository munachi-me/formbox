import { getEnv, integrationsConfigured } from "@/lib/env";
import { Badge, PageHeader, Panel, StatCard } from "@/components/ui";
import {
  BrainCircuit,
  CheckCircle2,
  Cloud,
  Database,
  Fingerprint,
  Plug,
  Radio,
  Server,
  ShieldCheck,
} from "lucide-react";

export default async function Integrations() {
  const flags = integrationsConfigured();
  const env = getEnv();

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
      description: "Signs member session cookies and invalidates them on password or access changes.",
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
      key: "aiGateway",
      name: "AI gateway",
      icon: BrainCircuit,
      configured: flags.aiGateway,
      description: "Powers form generation and writing suggestions in the builder.",
      env: ["NEON_AI_GATEWAY_BASE_URL", "NEON_AI_GATEWAY_TOKEN"],
      note: flags.aiGateway ? "Credentials configured" : "AI features hidden",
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

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Configured services" value={configuredCount} icon={<Plug className="h-3.5 w-3.5" />} detail={`of ${services.length} detected`} tone="brand" />
        <StatCard label="Object storage" value={flags.objectStorage ? "On" : "Off"} icon={<Cloud className="h-3.5 w-3.5" />} detail={flags.objectStorage ? "Credentials configured" : "Covers disabled"} />
        <StatCard label="AI gateway" value={flags.aiGateway ? "On" : "Off"} icon={<BrainCircuit className="h-3.5 w-3.5" />} detail={flags.aiGateway ? "Credentials configured" : "AI tools hidden"} />
        <StatCard label="Runtime" value={process.env.NODE_ENV === "production" ? "Production" : "Development"} icon={<Server className="h-3.5 w-3.5" />} detail={env.PORT ? `Port ${env.PORT}` : "Default port"} />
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
