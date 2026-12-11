import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, Section, SectionHeading } from "@/components/marketing";
import { ButtonLink } from "@/components/ui";
import { ArrowRight, Heart, ShieldCheck, Sparkles } from "lucide-react";

export const metadata = { title: "About" };

const VALUES = [
  {
    icon: Sparkles,
    title: "Simple by design",
    text: "A visual builder, useful templates, and settings that explain themselves. Complexity is a cost, not a feature.",
  },
  {
    icon: Heart,
    title: "Human first",
    text: "Responsive, accessible forms that respect the respondent's time — and the owner's attention.",
  },
  {
    icon: ShieldCheck,
    title: "Your data is yours",
    text: "Own your questions, responses, and exports with account-level access controls and no third-party tracking.",
  },
];

export default function About() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-16 pt-14 sm:pt-24">
          <div className="max-w-3xl">
            <Eyebrow>Our story</Eyebrow>
            <h1 className="mt-5 text-balance text-[38px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[56px]">
              Better questions make{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                better conversations
              </span>
              .
            </h1>
            <p className="mt-6 max-w-2xl text-[15px] leading-8 text-muted">
              FormBox makes it easy to build, share, and understand forms. We believe collecting
              information should feel thoughtful for the person asking and the person answering.
            </p>
            <ButtonLink href="/register" size="lg" className="mt-8">
              Build your first form <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </Section>

        <Section className="pb-20">
          <div className="grid gap-10 border-t border-line pt-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">01 — Why</p>
              <h2 className="mt-3 text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                Forms are infrastructure for understanding.
              </h2>
            </div>
            <div className="space-y-4 text-[13.5px] leading-7 text-muted">
              <p>
                Most form tools are either too limited to trust or too complicated to enjoy. FormBox
                sits between those poles: a focused builder, honest limits, and analytics that come
                from the responses you actually collected.
              </p>
              <p>
                This release is deliberately small and complete. It does not promise billing,
                email delivery, or file-upload questions that are not implemented. What it does
                include works end to end — authentication, ownership checks, autosave, submissions,
                exports, analytics, plans, and an administrator control center.
              </p>
            </div>
          </div>
        </Section>

        <Section className="pb-20">
          <SectionHeading eyebrow="What we value" title="Three principles, applied everywhere." />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {VALUES.map((value) => (
              <div key={value.title} className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                <value.icon className="h-5 w-5 text-brand" />
                <h3 className="mt-4 text-[14px] font-semibold text-ink">{value.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-muted">{value.text}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section className="pb-20">
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-10">
            <div className="grid gap-8 sm:grid-cols-3">
              {[
                ["12", "Question types"],
                ["8", "Editable templates"],
                ["1", "Place for your responses"],
              ].map(([value, label]) => (
                <div key={label} className="border-l-2 border-brand pl-4">
                  <p className="text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
                    {value}
                  </p>
                  <p className="mt-2 text-[11.5px] uppercase tracking-[0.08em] text-muted">{label}</p>
                </div>
              ))}
            </div>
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
