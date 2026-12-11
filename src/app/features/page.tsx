import { Footer, Navbar } from "@/components/Chrome";
import {
  BuilderMock,
  CtaBand,
  Eyebrow,
  Section,
  SectionHeading,
  TrustRow,
} from "@/components/marketing";
import { ButtonLink } from "@/components/ui";
import {
  ArrowRight,
  BarChart3,
  Download,
  Gauge,
  Layers,
  Link2,
  LockKeyhole,
  MousePointer2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";

export const metadata = { title: "Features" };

const CAPABILITIES = [
  {
    icon: MousePointer2,
    title: "Visual form builder",
    text: "Add twelve question types, reorder by drag and drop or keyboard, edit in context, and rely on autosave.",
  },
  {
    icon: SlidersHorizontal,
    title: "Settings that make sense",
    text: "Submit text, confirmation copy, email collection, response limits, and form closure — all in one inspector.",
  },
  {
    icon: Link2,
    title: "Share anywhere",
    text: "Publish a clean public URL. Respondents answer without signing up, on any screen size.",
  },
  {
    icon: BarChart3,
    title: "Analytics from real data",
    text: "Submission trends, answer distributions, and rating averages computed from actual responses.",
  },
  {
    icon: Download,
    title: "Own your data",
    text: "Read individual responses and export CSV with the original question labels attached.",
  },
  {
    icon: Layers,
    title: "Eight templates",
    text: "Contacts, events, feedback, hiring, education, surveys, and reviews — all fully editable.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    text: "Signed sessions, owner checks on every private route, validation, and rate-limited public submissions.",
  },
  {
    icon: Smartphone,
    title: "Responsive everywhere",
    text: "A builder that works on desktop and a filling experience designed for phones first.",
  },
];

const DETAILS = [
  {
    icon: Gauge,
    title: "Plans are real",
    text: "Free, Pro, and Business entitlements are stored in the database and enforced on the server. Usage is aggregated from actual records — never a mutable counter.",
  },
  {
    icon: LockKeyhole,
    title: "Access is explicit",
    text: "Every private API handler verifies the signed session and form ownership. Public routes expose published forms only.",
  },
  {
    icon: Sparkles,
    title: "AI is optional",
    text: "When an AI gateway is configured, you can draft a form or improve a question. Results stay a draft until you review and save them.",
  },
];

export default function Features() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-14 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>FormBox features</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[54px]">
              Everything you need to ask{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                better questions
              </span>
              .
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[14.5px] leading-7 text-muted">
              Create, share, collect, and understand — without the complexity of an enterprise
              form suite.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/register" size="lg">
                Get started free <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/pricing" size="lg" variant="outline">
                See plans
              </ButtonLink>
            </div>
          </div>
        </Section>

        <Section className="pb-16">
          <TrustRow />
        </Section>

        <Section className="pb-20">
          <div className="mx-auto max-w-4xl">
            <BuilderMock />
          </div>
        </Section>

        <Section className="pb-20">
          <SectionHeading
            eyebrow="Capabilities"
            title="A complete, quiet toolkit."
            description="Each capability is wired to the real application — not a placeholder."
          />
          <div className="mt-10 grid gap-x-10 gap-y-0 sm:grid-cols-2">
            {CAPABILITIES.map((capability, index) => (
              <div
                key={capability.title}
                className="flex gap-4 border-t border-line py-6 first:border-t-0 sm:[&:nth-child(2)]:border-t-0"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                  <capability.icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] text-faint">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                      {capability.title}
                    </h2>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-6 text-muted">{capability.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section className="pb-20">
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-10">
            <SectionHeading
              eyebrow="Under the surface"
              title="Built with restraint."
              description="The details that keep FormBox trustworthy as it grows."
            />
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {DETAILS.map((detail) => (
                <div key={detail.title}>
                  <detail.icon className="h-5 w-5 text-brand" />
                  <h3 className="mt-3 text-[13.5px] font-semibold text-ink">{detail.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-muted">{detail.text}</p>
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
