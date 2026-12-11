import { redirect } from "next/navigation";
import { Check, ShieldCheck } from "lucide-react";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { UsagePanel } from "@/components/UsagePanel";
import { PricingGrid } from "@/components/marketing";
import { Alert, Badge, PageHeader, Panel } from "@/components/ui";

export const metadata = { title: "Plan & usage" };

export default async function PlanSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const definitions = await db.select().from(plans);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account settings"
        title="Plan & usage"
        description="Understand your current entitlements, live usage, and what changes on another plan."
        actions={<Badge tone="warning">Paid plans coming soon</Badge>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr] xl:items-start">
        <UsagePanel userId={user.id} />
        <Panel title="How limits work" description="Enforced on the server from your actual records.">
          <ul className="space-y-2.5 text-[11.5px] leading-5 text-muted">
            {[
              "Limits are checked before a quota-consuming action runs.",
              "Existing forms and responses stay available at a limit.",
              "Monthly responses reset on the first day of each month (UTC).",
              "An administrator can assign a plan; checkout is not available yet.",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-start gap-2 border-t border-line pt-3 text-[10.5px] leading-5 text-faint">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Usage is aggregated from your forms and responses. Limits never delete older data automatically.
          </div>
        </Panel>
      </div>

      <Panel title="Compare plans" description="Every limit comes from the plan definitions stored in the database.">
        <PricingGrid definitions={definitions} currentPlan={user.planId} compact />
      </Panel>

      <Alert tone="info" title="Subscriptions are not available yet">
        Free, Pro, and Business define explicit limits. No payment provider or checkout exists in this release. An authenticated administrator can assign a plan when needed.
      </Alert>
    </div>
  );
}
