import { Footer, Navbar } from "@/components/Chrome";
import {
  BuilderMock,
  CtaBand,
  Eyebrow,
  Section,
  SectionHeading,
  Steps,
  TrustRow,
} from "@/components/marketing";
import { TemplatePreview } from "@/components/TemplatePreview";
import { ButtonLink } from "@/components/ui";
import { getPublicTemplates } from "@/lib/template-library";
import { ArrowRight, BarChart3, Check, Download, Link2, MousePointer2, SlidersHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "How it works",
  description: "See how FormBox takes you from a blank page to a published form and usable responses.",
};

export default async function HowItWorks() {
  const templates = await getPublicTemplates();
  const example = templates.find((template) => template.featured) ?? templates[0];

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-12 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>How it works</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              From blank page to{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">real answers</span>.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[14px] leading-7 text-muted">
              Three direct steps. No setup maze, no hidden workflow, and no features that only exist in a screenshot.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/register" size="lg">Start free <ArrowRight className="h-4 w-4" /></ButtonLink>
              <ButtonLink href="/templates" size="lg" variant="outline">Start from a template</ButtonLink>
            </div>
          </div>
        </Section>

        <Section className="pb-16"><TrustRow /></Section>

        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-brand-strong">STEP 01</p>
              <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-ink sm:text-[34px]">Build the form.</h2>
              <p className="mt-3 text-[13.5px] leading-7 text-muted">
                Add questions from the twelve supported types, reorder them, and tune the settings. The builder autosaves as you work.
              </p>
              <ul className="mt-5 space-y-2.5 text-[12.5px] text-muted">
                {[
                  { icon: MousePointer2, text: "Add, duplicate, and reorder questions." },
                  { icon: SlidersHorizontal, text: "Set required fields, options, and response limits." },
                  { icon: Check, text: "Preview the public form before publishing." },
                ].map((item) => (
                  <li key={item.text} className="flex gap-2.5"><item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />{item.text}</li>
                ))}
              </ul>
            </div>
            <BuilderMock />
          </div>
        </Section>

        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div className="order-2 lg:order-1">
              {example ? (
                <TemplatePreview title={example.name} description={example.description} questions={example.questions} />
              ) : (
                <div className="rounded-xl border border-line bg-surface p-8 text-center text-[12px] text-muted">Publish a form to see a live preview.</div>
              )}
            </div>
            <div className="order-1 lg:order-2">
              <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-brand-strong">STEP 02</p>
              <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-ink sm:text-[34px]">Share one clean link.</h2>
              <p className="mt-3 text-[13.5px] leading-7 text-muted">
                Publish the form and share its public URL. Respondents do not need an account, and the page works on phones first.
              </p>
              <ul className="mt-5 space-y-2.5 text-[12.5px] text-muted">
                {[
                  { icon: Link2, text: "Public links with no respondent sign-up." },
                  { icon: Check, text: "Required fields and answer rules enforced on submit." },
                  { icon: SlidersHorizontal, text: "Close a form or cap responses at any time." },
                ].map((item) => (
                  <li key={item.text} className="flex gap-2.5"><item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />{item.text}</li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        <Section className="pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            <div>
              <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-brand-strong">STEP 03</p>
              <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-ink sm:text-[34px]">Understand the answers.</h2>
              <p className="mt-3 text-[13.5px] leading-7 text-muted">
                Read individual responses, search and filter the list, and export everything as CSV. Basic analytics is computed from the same records.
              </p>
              <ul className="mt-5 space-y-2.5 text-[12.5px] text-muted">
                {[
                  { icon: BarChart3, text: "Submission trends and answer distributions." },
                  { icon: Download, text: "CSV export with original question labels." },
                  { icon: Link2, text: "Response detail pages for every submission." },
                ].map((item) => (
                  <li key={item.text} className="flex gap-2.5"><item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />{item.text}</li>
                ))}
              </ul>
              <ButtonLink href="/features" variant="outline" className="mt-5">See all features <ArrowRight className="h-3.5 w-3.5" /></ButtonLink>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Response overview</p>
                <span className="text-[10px] text-faint">Your live workspace</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "Responses", value: "—" },
                  { label: "Completion", value: "—" },
                  { label: "Avg. rating", value: "—" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-line bg-canvas/50 p-3">
                    <p className="text-[9.5px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
                    <p className="mt-1 text-[18px] font-semibold tracking-[-0.03em] text-ink">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-line bg-canvas/40 p-4">
                <p className="text-[10.5px] text-muted">Submissions</p>
                <div className="mt-3 flex h-24 items-end gap-1.5">
                  {[10, 18, 14, 22, 19, 26, 24, 30, 28, 34, 32, 38].map((height, index) => (
                    <span key={index} className="flex-1 rounded-sm bg-line" style={{ height: `${height}%` }} />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-4 text-faint">Your dashboard fills with real data as responses arrive.</p>
            </div>
          </div>
        </Section>

        <Section className="pb-20">
          <SectionHeading align="center" eyebrow="The short version" title="Build. Share. Understand." description="The same three-step loop, with no unnecessary detours." />
          <div className="mt-8"><Steps /></div>
        </Section>

        <Section className="pb-20"><CtaBand /></Section>
      </main>
      <Footer />
    </>
  );
}
