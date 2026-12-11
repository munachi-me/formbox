import Link from "next/link";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { UsagePanel } from "@/components/UsagePanel";
import { PricingGrid } from "@/components/marketing";
import { Alert, Badge, ButtonLink, PageHeader, Panel } from "@/components/ui";
import { ArrowRight, Check, CreditCard, Gauge, ShieldCheck } from "lucide-react";

export default async function PlanPage() {
  const user = (await getCurrentUser())!;
  const definitions = await db.select().from(plans);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account / Plan & usage"
        title="Plan & usage"
        description="See what your current plan includes, how much you have used, and what changes on another plan."
        actions={
          <>
            <ButtonLink href="/pricing" variant="outline">Compare plans</ButtonLink>
            <ButtonLink href="/dashboard/settings">Account settings</ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <UsagePanel userId={user.id} />
        <div className="space-y-4">
          <Panel title="How limits work" description="Server-enforced, based on actual records.">
            <ul className="space-y-3 text-[12px] leading-5 text-muted">
              {[
                "Limits are checked on the server before a quota-consuming action runs.",
                "Existing forms and responses stay available when you reach a limit.",
                "Monthly responses reset on the first day of each month (UTC).",
                "Paid plans are defined and enforced, but checkout is not available yet.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-ink"><ShieldCheck className="h-3.5 w-3.5 text-brand-strong" /> Your data stays yours</div>
            <p className="mt-1.5 text-[11.5px] leading-5 text-muted">Usage is aggregated from your forms and responses. Limits never delete older data automatically.</p>
            <Link href="/dashboard/settings" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong dark:text-brand">Manage account <ArrowRight className="h-3 w-3" /></Link>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">Plan comparison</p>
            <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-ink">Free, Pro, and Business.</h2>
            <p className="mt-1 text-[12px] text-muted">Every limit comes from the plan definitions stored in the database.</p>
          </div>
          <Badge tone="warning">Paid plans coming soon</Badge>
        </div>
        <div className="mt-5">
          <PricingGrid definitions={definitions} currentPlan={user.planId} compact />
        </div>
      </div>

      <Alert tone="info" title="Subscriptions are not available yet">
        Pro and Business are defined so limits are explicit, not so they can be sold today. No payment provider or checkout exists in this release. An authenticated administrator can assign a plan when needed.
      </Alert>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: CreditCard, title: "Current plan", body: `You are on the ${user.planId} plan.`, href: "/pricing" },
          { icon: Gauge, title: "Usage details", body: "See forms, responses, and storage against every limit.", href: "/dashboard" },
          { icon: ArrowRight, title: "Questions?", body: "Read the FAQ or send a message to the team.", href: "/faq" },
        ].map((item) => (
          <Link key={item.title} href={item.href} className="lift rounded-xl border border-line bg-surface p-4 shadow-xs">
            <item.icon className="h-4 w-4 text-brand-strong" />
            <p className="mt-2 text-[12px] font-semibold text-ink">{item.title}</p>
            <p className="mt-1 text-[11px] leading-5 text-muted">{item.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export const metadata = { title: "Plan & usage" };
