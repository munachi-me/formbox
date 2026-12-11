import Link from "next/link";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, FaqList, PricingGrid, Section, SectionHeading } from "@/components/marketing";
import { Alert, Badge, Table, Td, Th } from "@/components/ui";
import { Check, Minus } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pricing" };

const FAQ = [
  {
    q: "What happens when I reach a limit?",
    a: "Existing data stays available. New quota-consuming actions — creating a form, publishing another, adding questions, or accepting new responses — stop until usage resets or you free up space by deleting records.",
  },
  {
    q: "Do you delete older responses automatically?",
    a: "No. Retained responses are never deleted to enforce a limit. You stay in control of what is removed.",
  },
  {
    q: "Can I upgrade today?",
    a: "Not yet. Pro and Business are defined and enforced, but there is no checkout or payment provider. Only a separately authenticated administrator can assign a plan.",
  },
  {
    q: "Are the Pro and Business capacities guaranteed?",
    a: "They are proposed capacities shown for transparency. They are not for sale and may change before subscriptions launch.",
  },
];

const FEATURE_ROWS: { label: string; key: "basicAnalytics" | "csvExport" | "advancedAnalytics" | "removeBranding" | "customThemes" | "ai" | "teams" }[] = [
  { label: "Response analytics", key: "basicAnalytics" },
  { label: "CSV export", key: "csvExport" },
  { label: "Advanced analytics", key: "advancedAnalytics" },
  { label: "Remove FormBox branding", key: "removeBranding" },
  { label: "Custom themes", key: "customThemes" },
  { label: "AI assistance", key: "ai" },
  { label: "Team workflows", key: "teams" },
];

export default async function Pricing() {
  const user = await getCurrentUser();
  const definitions = await db.select().from(plans);
  const ordered = ["free", "pro", "business"]
    .map((id) => definitions.find((p) => p.id === id))
    .filter(Boolean) as typeof definitions;

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-12 pt-14 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Plans</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              Simple plans.{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                Honest limits.
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-7 text-muted">
              Start free and stay free during launch. Every limit below is enforced by the server
              and visible in your workspace.
            </p>
          </div>
        </Section>

        <Section className="pb-14">
          <PricingGrid definitions={definitions} currentPlan={user?.planId} />
          <div className="mt-4">
            <Alert tone="info" title="Subscriptions are not available yet">
              Pro and Business are defined so limits are explicit, not so they can be sold today.
              No payment provider or checkout exists in this release.
            </Alert>
          </div>
        </Section>

        <Section className="pb-20">
          <SectionHeading
            eyebrow="Compare"
            title="Every entitlement, side by side."
            description="These values come from the plan definitions stored in the database, not from this page."
          />
          <div className="mt-8 overflow-hidden rounded-xl border border-line bg-surface">
            <Table minWidth="min-w-[720px]">
              <thead>
                <tr>
                  <Th className="w-[38%]">Entitlement</Th>
                  {ordered.map((plan) => (
                    <Th key={plan.id} align="center">
                      <span className="capitalize text-ink">{plan.id}</span>
                      {user?.planId === plan.id && (
                        <Badge tone="success" className="ml-1.5">You</Badge>
                      )}
                    </Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Forms", "forms"],
                  ["Published forms", "publishedForms"],
                  ["Questions per form", "questions"],
                  ["Responses per calendar month (UTC)", "monthlyResponses"],
                  ["Retained responses", "storedResponses"],
                  ["AI requests per month", "monthlyAiRequests"],
                ].map(([label, key]) => (
                  <tr key={key} className="hover:bg-subtle/50">
                    <Td className="text-[12.5px] text-muted">{label}</Td>
                    {ordered.map((plan) => (
                      <Td key={plan.id} align="center" className="font-medium tabular-nums">
                        {plan.limits[key as keyof typeof plan.limits]}
                      </Td>
                    ))}
                  </tr>
                ))}
                <tr className="hover:bg-subtle/50">
                  <Td className="text-[12.5px] text-muted">Tracked cover storage</Td>
                  {ordered.map((plan) => (
                    <Td key={plan.id} align="center" className="font-medium tabular-nums">
                      {Math.round(plan.limits.storageBytes / 1048576)} MB
                    </Td>
                  ))}
                </tr>
                {FEATURE_ROWS.map((row) => (
                  <tr key={row.key} className="hover:bg-subtle/50">
                    <Td className="text-[12.5px] text-muted">{row.label}</Td>
                    {ordered.map((plan) => (
                      <Td key={plan.id} align="center">
                        {plan.features[row.key] ? (
                          <Check className="mx-auto h-4 w-4 text-brand" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-faint" />
                        )}
                      </Td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <p className="mt-3 text-[11.5px] text-faint">
            Plan definitions can be edited by an administrator from the control center. Changes are
            audited. <Link href="/terms" className="underline decoration-line-strong underline-offset-4 hover:text-ink">Read the terms</Link>.
          </p>
        </Section>

        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <SectionHeading eyebrow="FAQ" title="Before you start." />
            <FaqList items={FAQ} />
          </div>
        </Section>

        <Section className="pb-20">
          <CtaBand />
        </Section>
      </main>
      <Footer />
    </>
  );
}
