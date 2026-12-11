import { getSettings } from "@/lib/platform";
import { integrationsConfigured } from "@/lib/env";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { Clock, KeyRound, ShieldCheck } from "lucide-react";

export default async function Settings() {
  const settings = await getSettings();
  const flags = integrationsConfigured();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Settings"
        title="Platform settings"
        description="Global behavior that applies to every account and public form."
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <SettingsManager initial={settings} />

        <div className="space-y-4">
          <Panel title="Security posture">
            <ul className="space-y-3 text-[11.5px] leading-5 text-muted">
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                Admin sessions are signed HTTP-only cookies with an eight-hour lifetime.
              </li>
              <li className="flex gap-2.5">
                <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                Credentials come from server environment secrets, never from the database.
              </li>
              <li className="flex gap-2.5">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                Failed admin sign-ins are rate-limited per client address.
              </li>
            </ul>
          </Panel>

          <Panel title="Runtime">
            <dl className="space-y-2.5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Environment</dt>
                <dd><Badge tone={process.env.NODE_ENV === "production" ? "brand" : "neutral"}>{process.env.NODE_ENV ?? "development"}</Badge></dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Object storage</dt>
                <dd><Badge tone={flags.objectStorage ? "success" : "neutral"} dot>{flags.objectStorage ? "Connected" : "Off"}</Badge></dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">AI gateway</dt>
                <dd><Badge tone={flags.aiGateway ? "success" : "neutral"} dot>{flags.aiGateway ? "Connected" : "Off"}</Badge></dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Database</dt>
                <dd><Badge tone={flags.database ? "success" : "neutral"} dot>{flags.database ? "Connected" : "Local"}</Badge></dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Scope">
            <p className="text-[11.5px] leading-5 text-muted">
              These settings do not override plan entitlements. Per-account limits are managed under
              Plans, and individual accounts are managed under Members.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export const metadata = { title: "Settings" };
