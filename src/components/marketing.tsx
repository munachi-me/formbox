import Link from "next/link";
import type { PlanLimits } from "@/db/schema";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleCheck,
  FileText,
  Gauge,
  Layers,
  Link2,
  LockKeyhole,
  MessageSquare,
  MousePointer2,
  Sparkles,
  Star,
  Users,
  Zap,
} from "lucide-react";
import { Badge, ButtonLink } from "./ui";
import { cn } from "@/lib/utils";

export function Section({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("px-4 sm:px-6 lg:px-8", className)}>
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-muted">
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "mx-auto max-w-2xl text-center", className)}>
      {eyebrow && (
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-brand-strong dark:text-brand">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2.5 text-balance text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[36px]">
        {title}
      </h2>
      {description && (
        <p className="mt-3.5 text-balance text-[14px] leading-7 text-muted">{description}</p>
      )}
    </div>
  );
}

/** A decorative, realistic preview of the builder. Purely presentational. */
export function BuilderMock({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <div className="absolute -inset-6 -z-10 rounded-[28px] bg-brand-soft/60 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lg">
        <div className="flex h-9 items-center justify-between border-b border-line bg-subtle/50 px-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-line-strong" />
            <span className="h-2 w-2 rounded-full bg-line-strong" />
            <span className="h-2 w-2 rounded-full bg-line-strong" />
          </div>
          <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[9px] text-faint">
            formbox.app/builder
          </span>
          <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
            <CircleCheck className="h-2.5 w-2.5" /> Saved
          </span>
        </div>
        <div className="grid grid-cols-[86px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)_150px]">
          <div className="hidden border-r border-line bg-subtle/30 p-2.5 sm:block">
            <p className="mb-2 font-mono text-[8px] uppercase tracking-widest text-faint">Add</p>
            {[
              ["Short text", FileText],
              ["Long text", Layers],
              ["Choice", CircleCheck],
              ["Rating", Star],
              ["Email", MessageSquare],
            ].map(([label, Icon]) => {
              const I = Icon as typeof FileText;
              return (
                <div
                  key={label as string}
                  className="mb-0.5 flex items-center gap-1.5 rounded px-1.5 py-1 text-[9px] text-muted"
                >
                  <I className="h-2.5 w-2.5 text-brand" /> {label as string}
                </div>
              );
            })}
          </div>
          <div className="min-w-0 bg-canvas/60 p-3 sm:p-4">
            <div className="rounded-xl border border-line bg-surface p-3 shadow-xs sm:p-4">
              <div className="mb-3 h-1 w-8 rounded-full bg-brand" />
              <p className="text-[13px] font-semibold tracking-tight text-ink">Product feedback</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                Help us make FormBox better. Takes about 2 minutes.
              </p>
              <div className="mt-3 space-y-2">
                <div>
                  <p className="text-[9px] font-medium text-ink">
                    How would you rate your experience? <span className="text-danger">*</span>
                  </p>
                  <div className="mt-1 flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "h-3.5 w-3.5",
                          n <= 4 ? "fill-amber-400 text-amber-400" : "text-line-strong"
                        )}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[9px] font-medium text-ink">What should we improve?</p>
                  <div className="mt-1 h-9 rounded-md border border-line bg-canvas/60" />
                </div>
                <div className="flex gap-1.5">
                  {["Design", "Speed", "Templates"].map((t, i) => (
                    <span
                      key={t}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[8px]",
                        i === 0
                          ? "border-brand bg-brand-soft text-brand-strong"
                          : "border-line text-muted"
                      )}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="h-6 w-16 rounded-md bg-brand" />
              </div>
            </div>
          </div>
          <div className="hidden border-l border-line bg-surface p-2.5 sm:block">
            <p className="mb-2 text-[8.5px] font-semibold text-ink">Question</p>
            <div className="mb-1.5 text-[7.5px] text-faint">Question title</div>
            <div className="mb-2 rounded border border-line px-1.5 py-1 text-[8px] text-ink">
              How would you rate…
            </div>
            <div className="mb-1.5 text-[7.5px] text-faint">Type</div>
            <div className="mb-2 flex items-center justify-between rounded border border-line px-1.5 py-1 text-[8px] text-ink">
              Rating <ChevronDown className="h-2 w-2 text-faint" />
            </div>
            <div className="flex items-center justify-between rounded border border-line px-1.5 py-1.5 text-[8px] text-muted">
              Required <span className="h-2.5 w-4 rounded-full bg-brand" />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-3 hidden rounded-xl border border-line bg-elevated p-2.5 shadow-md sm:block">
        <p className="text-[8px] uppercase tracking-widest text-faint">Responses today</p>
        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="text-lg font-semibold tracking-tight text-ink">128</span>
          <span className="text-[8px] font-medium text-emerald-600 dark:text-emerald-400">+24%</span>
        </div>
        <div className="mt-1 flex h-5 items-end gap-0.5">
          {[30, 45, 38, 60, 52, 75, 68, 90, 82, 100].map((h, i) => (
            <span key={i} className="w-1 rounded-sm bg-brand/70" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      <div className="absolute -right-2 -top-4 hidden items-center gap-1.5 rounded-lg border border-line bg-elevated px-2.5 py-1.5 shadow-md sm:flex">
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-soft text-brand-strong">
          <Link2 className="h-2.5 w-2.5" />
        </span>
        <div>
          <p className="text-[8px] uppercase tracking-widest text-faint">Published</p>
          <p className="font-mono text-[8.5px] text-ink">formbox.app/f/feedback</p>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: MousePointer2,
    title: "A builder that stays out of the way",
    description:
      "Twelve question types, inline editing, keyboard-friendly reordering, and autosave that just works.",
    span: "lg:col-span-2",
  },
  {
    icon: BarChart3,
    title: "Analytics from real answers",
    description: "Trends, distributions, and averages computed from your actual submissions.",
  },
  {
    icon: Gauge,
    title: "Plans that are enforced, not decorative",
    description: "Clear Free, Pro, and Business entitlements backed by server-side checks.",
  },
  {
    icon: LockKeyhole,
    title: "Private by default",
    description:
      "Owner-only access, server-side validation, rate-limited submissions, and no third-party tracking.",
  },
  {
    icon: Sparkles,
    title: "Optional AI assistance",
    description:
      "Draft a form or sharpen a question when the AI gateway is configured. Always reviewed by you.",
    span: "lg:col-span-2",
  },
];

export function FeatureGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((feature) => (
        <div
          key={feature.title}
          className={cn(
            "lift rounded-xl border border-line bg-surface p-5 shadow-xs",
            feature.span
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
            <feature.icon className="h-4 w-4" />
          </span>
          <h3 className="mt-4 text-[14px] font-semibold tracking-[-0.01em] text-ink">
            {feature.title}
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-6 text-muted">{feature.description}</p>
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  {
    number: "01",
    title: "Build",
    description: "Start blank or from a template. Add questions, set rules, and watch it save.",
    icon: Layers,
  },
  {
    number: "02",
    title: "Share",
    description: "Publish to a clean public link. Respondents never need an account.",
    icon: Link2,
  },
  {
    number: "03",
    title: "Understand",
    description: "Read responses, export CSV, and see what the numbers are telling you.",
    icon: BarChart3,
  },
];

export function Steps() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {STEPS.map((step) => (
        <div key={step.number} className="relative rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-faint">{step.number}</span>
            <step.icon className="h-4 w-4 text-brand" />
          </div>
          <h3 className="mt-6 text-[15px] font-semibold tracking-[-0.01em] text-ink">{step.title}</h3>
          <p className="mt-1.5 text-[12.5px] leading-6 text-muted">{step.description}</p>
        </div>
      ))}
    </div>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {items.map((item) => (
        <details key={item.q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-medium text-ink marker:hidden">
            {item.q}
            <ChevronDown className="h-4 w-4 shrink-0 text-faint transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 max-w-2xl pr-8 text-[12.5px] leading-6 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-ink px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16">
      <div className="pointer-events-none absolute inset-0 opacity-[0.18] dot-grid" />
      <div className="relative mx-auto max-w-xl">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-brand-contrast/60">
          Start today
        </p>
        <h2 className="mt-3 text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-brand-contrast sm:text-[36px]">
          Your next big idea starts with a{" "}
          <span className="font-serif italic font-normal">question</span>.
        </h2>
        <p className="mt-3 text-[13px] leading-6 text-brand-contrast/65">
          Build your first form in minutes. Free during launch, no credit card required.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <ButtonLink href="/register" size="lg" className="bg-brand-contrast text-ink hover:bg-brand-contrast/90">
            Start building free
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink
            href="/templates"
            size="lg"
            variant="ghost"
            className="text-brand-contrast/80 hover:bg-brand-contrast/10 hover:text-brand-contrast"
          >
            Browse templates
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

const PLAN_LABELS: Record<string, { tagline: string; featured?: boolean }> = {
  free: { tagline: "Create and share forms with essential insights." },
  pro: { tagline: "More room for independent creators.", featured: true },
  business: { tagline: "Built for future team workflows." },
};

const PLAN_FEATURES: Record<string, string[]> = {
  free: ["All 12 question types", "Public share links", "Response analytics", "CSV export"],
  pro: ["Everything in Free", "More forms and responses", "Higher question limits", "Advanced analytics"],
  business: ["Everything in Pro", "Team-ready capacity", "Priority entitlements", "Custom themes"],
};

export function PricingGrid({
  definitions,
  currentPlan,
  compact,
}: {
  definitions: { id: string; limits: PlanLimits; available: boolean }[];
  currentPlan?: string;
  compact?: boolean;
}) {
  const order = ["free", "pro", "business"];
  const plans = order
    .map((id) => definitions.find((p) => p.id === id))
    .filter(Boolean) as { id: string; limits: PlanLimits; available: boolean }[];

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {plans.map((plan) => {
        const meta = PLAN_LABELS[plan.id] ?? { tagline: "" };
        const isCurrent = currentPlan === plan.id;
        return (
          <div
            key={plan.id}
            className={cn(
              "relative flex flex-col rounded-xl border bg-surface p-5",
              meta.featured
                ? "border-brand/40 shadow-md ring-1 ring-brand/15"
                : "border-line shadow-xs"
            )}
          >
            {meta.featured && (
              <span className="absolute -top-2.5 left-5 rounded-full bg-brand px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-brand-contrast">
                Most complete
              </span>
            )}
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold capitalize tracking-[-0.01em] text-ink">
                {plan.id}
              </h3>
              {isCurrent ? (
                <Badge tone="success" dot>Current plan</Badge>
              ) : plan.id !== "free" ? (
                <Badge tone="neutral">Coming soon</Badge>
              ) : null}
            </div>
            <p className="mt-1 min-h-10 text-[12px] leading-5 text-muted">{meta.tagline}</p>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
                {plan.id === "free" ? "$0" : "Soon"}
              </span>
              {plan.id === "free" && <span className="text-[11px] text-muted">forever</span>}
            </div>

            <div className="mt-5">
              {plan.id === "free" ? (
                <ButtonLink
                  href={currentPlan ? "/dashboard" : "/register"}
                  variant={meta.featured ? "primary" : "secondary"}
                  className="w-full"
                >
                  {currentPlan ? "Go to dashboard" : "Get started"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </ButtonLink>
              ) : (
                <div className="flex h-9 w-full items-center justify-center rounded-lg border border-dashed border-line text-[12px] text-faint">
                  Subscriptions coming soon
                </div>
              )}
            </div>

            <ul className="mt-5 space-y-2 border-t border-line pt-4">
              {(PLAN_FEATURES[plan.id] ?? []).map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[12px] text-muted">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  {feature}
                </li>
              ))}
            </ul>

            {!compact && (
              <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-[11.5px]">
                {[
                  ["Forms", plan.limits.forms],
                  ["Published forms", plan.limits.publishedForms],
                  ["Questions per form", plan.limits.questions],
                  ["Responses / month", plan.limits.monthlyResponses],
                  ["Stored responses", plan.limits.storedResponses],
                  ["Cover storage", `${Math.round(plan.limits.storageBytes / 1048576)} MB`],
                  ["AI requests / month", plan.limits.monthlyAiRequests],
                ].map(([label, value]) => (
                  <div key={label as string} className="flex items-center justify-between gap-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-medium tabular-nums text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {plan.id !== "free" && !compact && (
              <p className="mt-4 text-[10.5px] leading-5 text-faint">
                Proposed capacity, shown for transparency. Paid capabilities are not active or
                purchasable.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const TRUST_POINTS = [
  { icon: Users, label: "Built for creators and small teams" },
  { icon: Zap, label: "Autosave in the builder" },
  { icon: FileText, label: "CSV export included" },
  { icon: Star, label: "8 ready-made templates" },
];

export function TrustRow() {
  return (
    <div className="grid grid-cols-2 gap-3 border-y border-line py-5 sm:grid-cols-4">
      {TRUST_POINTS.map((point) => (
        <div key={point.label} className="flex items-center gap-2 text-[11.5px] text-muted">
          <point.icon className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="leading-5">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

export function MiniLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-strong transition-colors hover:text-brand dark:text-brand"
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}
