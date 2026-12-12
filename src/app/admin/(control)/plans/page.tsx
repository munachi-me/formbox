import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { adminData } from "@/lib/admin-data";
import { PlanEditor } from "@/components/admin/PlanEditor";
import { Badge, PageHeader, StatCard } from "@/components/ui";
import { CreditCard, Users, Wallet } from "lucide-react";

const ORDER = ["free", "pro", "business"];

export default async function Plans() {
  const [allPlans, { creators }] = await Promise.all([
    db.select().from(plans).orderBy(asc(plans.id)),
    adminData(),
  ]);
  const sorted = [...allPlans].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Plans"
        title="Plans & entitlements"
        description="Server-enforced limits and features for each plan. Changes apply immediately."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {sorted.map((plan) => (
          <StatCard
            key={plan.id}
            label={`${plan.id} accounts`}
            value={creators.filter((m) => m.planId === plan.id).length}
            icon={<Users className="h-3.5 w-3.5" />}
            detail={`${plan.available ? "Publicly offered" : "Not publicly offered"}`}
            tone={plan.id === "business" ? "brand" : "default"}
          />
        ))}
      </div>

      <div className="space-y-4">
        {sorted.map((plan) => (
          <section key={plan.id} className="rounded-xl border border-line bg-surface shadow-xs">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                  <Wallet className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="flex items-center gap-2 text-[13.5px] font-semibold capitalize text-ink">
                    {plan.id}
                    <Badge tone={plan.available ? "success" : "neutral"} dot>
                      {plan.available ? "Available" : "Hidden"}
                    </Badge>
                  </h2>
                  <p className="text-[10.5px] text-faint">
                    {creators.filter((m) => m.planId === plan.id).length} account
                    {creators.filter((m) => m.planId === plan.id).length === 1 ? "" : "s"} · updated{" "}
                    {plan.updatedAt.toLocaleDateString()}
                  </p>
                </div>
              </div>
              <CreditCard className="h-4 w-4 text-faint" />
            </header>
            <div className="p-4 sm:p-5">
              <PlanEditor id={plan.id} limits={plan.limits} features={plan.features} />
            </div>
          </section>
        ))}
      </div>

      <p className="text-[10.5px] text-faint">
        Limits are enforced server-side inside account-locked transactions. Editing them does not
        create subscriptions or charge accounts.
      </p>
    </div>
  );
}

export const metadata = { title: "Plans" };
