import Link from "next/link";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getPublicTemplates } from "@/lib/template-library";
import { Footer, Navbar } from "@/components/Chrome";
import {
  BuilderMock,
  CtaBand,
  Eyebrow,
  FaqList,
  FeatureGrid,
  MiniLink,
  PricingGrid,
  Section,
  SectionHeading,
  Steps,
  TrustRow,
} from "@/components/marketing";
import { ButtonLink } from "@/components/ui";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  Check,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  LayoutTemplate,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

export const dynamic = "force-dynamic";

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  GraduationCap,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Users,
  HeartHandshake,
  HeartPulse,
  Sparkles,
  LayoutTemplate,
};

const FAQ = [
  {
    q: "What can I build with FormBox?",
    a: "Contact forms, event registrations, customer feedback, job applications, course sign-ups, surveys, and product reviews. Every template is fully editable.",
  },
  {
    q: "Do respondents need an account?",
    a: "No. Published forms live at a public link and can be answered by anyone. Form owners always need an account to build and read responses.",
  },
  {
    q: "Is FormBox free?",
    a: "Yes. FormBox is free during its initial release with real, server-enforced limits. Pro and Business plans are defined but not yet purchasable.",
  },
  {
    q: "Where does my data live?",
    a: "Forms and responses are stored in PostgreSQL and only visible to their owner. You can export responses as CSV and delete forms or individual responses at any time.",
  },
];

export default async function Home() {
  const [user, definitions, templates] = await Promise.all([
    getCurrentUser(),
    db.select().from(plans),
    getPublicTemplates(),
  ]);
  const popularTemplates = [...templates]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.useCount - a.useCount)
    .slice(0, 4);

  return (
    <>
      <Navbar />
      <main className="overflow-hidden">
        {/* Hero */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] grid-paper opacity-50" />
          <div className="pointer-events-none absolute left-1/2 top-[-180px] -z-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-brand-soft/70 blur-[120px]" />
          <Section className="pb-14 pt-14 sm:pb-20 sm:pt-20">
            <div className="mx-auto max-w-3xl text-center">
              <Eyebrow>
                <Sparkles className="h-3 w-3 text-brand" />
                Form building, refined
              </Eyebrow>
              <h1 className="mt-5 text-balance text-[40px] font-semibold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[62px]">
                Ask better questions.
                <br />
                <span className="font-serif font-normal italic tracking-[-0.02em] text-brand-strong dark:text-brand">
                  Get answers that matter.
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-balance text-[14.5px] leading-7 text-muted sm:text-[15.5px]">
                FormBox is a calm, precise form builder for people who care about the details.
                Build in minutes, share with a link, and understand every response.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <ButtonLink href={user ? "/dashboard" : "/register"} size="lg">
                  {user ? "Open your workspace" : "Start building free"}
                  <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/templates" size="lg" variant="outline">
                  Browse templates
                </ButtonLink>
              </div>
              <p className="mt-4 text-[11.5px] text-faint">
                Free plan available · No credit card · 12 question types
              </p>
            </div>

            <div className="mx-auto mt-14 max-w-4xl sm:mt-16">
              <BuilderMock />
            </div>
          </Section>
        </div>

        <Section className="pb-16">
          <TrustRow />
        </Section>

        {/* Features */}
        <Section className="pb-20">
          <SectionHeading
            eyebrow="Everything included"
            title={
              <>
                The essentials, executed{" "}
                <span className="font-serif font-normal italic">properly</span>.
              </>
            }
            description="No dashboards full of noise. No features that only exist in a screenshot. Just the parts that help you collect and understand responses."
          />
          <div className="mt-10">
            <FeatureGrid />
          </div>
        </Section>

        {/* Steps */}
        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <SectionHeading
              eyebrow="The workflow"
              title="Build. Share. Understand."
              description="A short path from a blank page to a decision. FormBox keeps each step direct and visible."
            />
            <Steps />
          </div>
        </Section>

        {/* Benefits */}
        <Section className="pb-20">
          <SectionHeading
            eyebrow="Built for the work"
            title="One tool for individuals and teams."
            description="Start with a personal project or standardise a process across a team. The same careful workflow scales with you."
          />
          <div className="mt-8 grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-strong dark:text-brand">For individuals</p>
              <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">Collect what you need, without the clutter.</h3>
              <ul className="mt-4 space-y-2.5 text-[12.5px] leading-5 text-muted">
                {[
                  "Contact forms, RSVPs, feedback, and personal projects.",
                  "A clean public form that works on every screen.",
                  "Responses, CSV export, and basic analytics in one place.",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <ButtonLink href={user ? "/dashboard" : "/register"} variant="outline" className="mt-5">
                Start free <ArrowRight className="h-3.5 w-3.5" />
              </ButtonLink>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-strong dark:text-brand">For businesses</p>
              <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">A reliable intake layer for your team.</h3>
              <ul className="mt-4 space-y-2.5 text-[12.5px] leading-5 text-muted">
                {[
                  "Customer feedback, hiring, research, and internal requests.",
                  "Structured templates keep every submission consistent.",
                  "Publish, close, and manage responses with server-enforced limits.",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <ButtonLink href="/features" variant="outline" className="mt-5">
                See what is included <ArrowRight className="h-3.5 w-3.5" />
              </ButtonLink>
            </div>
          </div>
        </Section>

        {/* Templates */}
        <Section className="pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Template library"
              title="A head start for every idea."
              description={`${templates.length} real, editable starting points across ${new Set(templates.map((template) => template.category)).size} categories. Pick one and make it yours.`}
            />
            <MiniLink href="/templates">See all templates</MiniLink>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popularTemplates.map((template) => {
              const Icon = TEMPLATE_ICONS[template.icon] ?? LayoutTemplate;
              return (
                <Link
                  key={template.id}
                  href={`/templates/${template.slug}`}
                  className="lift group flex flex-col rounded-xl border border-line bg-surface p-4 shadow-xs"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-subtle text-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                    {template.category}
                  </p>
                  <h3 className="mt-1 text-[13.5px] font-semibold tracking-[-0.01em] text-ink">
                    {template.name}
                  </h3>
                  <p className="mt-1.5 flex-1 text-[12px] leading-5 text-muted">
                    {template.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong dark:text-brand">
                    {template.questions.length} questions
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </Section>

        {/* Pricing */}
        <Section className="pb-20">
          <SectionHeading
            align="center"
            eyebrow="Plans"
            title="Start free. Grow when you need to."
            description="Clear, server-enforced limits. No surprise charges, no fake checkout."
          />
          <div className="mt-10">
            <PricingGrid definitions={definitions} currentPlan={user?.planId} compact />
          </div>
          <p className="mt-5 text-center text-[11.5px] text-faint">
            <Link href="/pricing" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
              Compare every limit
            </Link>
          </p>
        </Section>

        {/* FAQ */}
        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
            <SectionHeading
              eyebrow="Good to know"
              title="Questions, answered."
              description="A few details about how FormBox works today."
            />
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
