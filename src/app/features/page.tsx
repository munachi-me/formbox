import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import {
  BuilderMock,
  CtaBand,
  Eyebrow,
  Section,
  SectionHeading,
  TrustRow,
} from "@/components/marketing";
import { Badge, ButtonLink } from "@/components/ui";
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardList,
  Download,
  FileUp,
  Gauge,
  Layers,
  Link2,
  LockKeyhole,
  Mail,
  MousePointer2,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";

export const metadata = {
  title: "Features",
  description: "Form building, sharing, response management, analytics, templates, and plan controls — the real FormBox feature set.",
};

const GROUPS = [
  {
    eyebrow: "Build",
    title: "A builder that stays out of the way.",
    items: [
      { icon: MousePointer2, title: "Visual builder", text: "Add, reorder, and edit questions in a focused canvas with a live inspector." },
      { icon: Layers, title: "12 question types", text: "Short and long text, choice, dropdown, email, number, phone, date, rating, scale, and yes/no." },
      { icon: SlidersHorizontal, title: "Useful settings", text: "Submit text, confirmation copy, email collection, response limits, and form closure." },
      { icon: ClipboardList, title: "70 templates", text: "Start with a real, editable structure for education, business, events, research, HR, and more." },
      { icon: Check, title: "Validation", text: "Required fields and answer rules are enforced on the client and again on the server." },
      { icon: Gauge, title: "Autosave", text: "Your builder changes are saved as you work, with clear save state." },
    ],
  },
  {
    eyebrow: "Collect",
    title: "A public form that feels finished.",
    items: [
      { icon: Link2, title: "Public links", text: "Publish a clean URL that works without a respondent account." },
      { icon: Mail, title: "Email capture", text: "Optionally collect respondent email alongside their answers." },
      { icon: LockKeyhole, title: "Response controls", text: "Set a response limit, close a form, and require one submission per respondent." },
      { icon: Smartphone, title: "Mobile first", text: "The public form is designed for small screens and comfortable touch targets." },
      { icon: ShieldCheck, title: "Spam resistance", text: "Origin checks and rate limiting protect public submission endpoints." },
      { icon: Sparkles, title: "Brand-consistent", text: "Light and dark themes, consistent typography, and a calm confirmation state." },
    ],
  },
  {
    eyebrow: "Understand",
    title: "Responses you can actually use.",
    items: [
      { icon: BarChart3, title: "Basic analytics", text: "Submission trends and answer distributions computed from actual responses." },
      { icon: Download, title: "CSV export", text: "Export responses with question labels and answer values intact." },
      { icon: ClipboardList, title: "Response management", text: "Search, filter, inspect, and delete individual responses." },
      { icon: Gauge, title: "Usage visibility", text: "See forms, published forms, monthly responses, and storage against your plan." },
    ],
  },
  {
    eyebrow: "Manage",
    title: "The account layer, handled.",
    items: [
      { icon: Users, title: "Account settings", text: "Update your profile, change your password, and manage your session." },
      { icon: LockKeyhole, title: "Secure auth", text: "Signed sessions, owner checks on private routes, and server-side validation." },
      { icon: Gauge, title: "Plan enforcement", text: "Free, Pro, and Business limits live in the database and are enforced on the server." },
      { icon: Palette, title: "Light and dark", text: "A complete theme system with carefully tuned surfaces and contrast." },
    ],
  },
];

const COMING_SOON = [
  { icon: Workflow, title: "Conditional logic", text: "Show or hide questions based on earlier answers." },
  { icon: FileUp, title: "File uploads", text: "Collect documents and images with storage limits." },
  { icon: BarChart3, title: "Advanced analytics", text: "Segment filters, cross-tabs, and deeper response breakdowns." },
  { icon: Palette, title: "Custom themes", text: "Brand forms with your own colors, typography, and cover treatment." },
  { icon: Sparkles, title: "Branding removal", text: "Remove the FormBox footer from public forms." },
  { icon: Users, title: "Team workspaces", text: "Shared forms, roles, and collaborative response access." },
  { icon: Mail, title: "Email notifications", text: "Get notified when a new response arrives." },
  { icon: Link2, title: "Integrations", text: "Send responses to the tools your team already uses." },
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
              Build, share, collect, and understand — without the complexity of an enterprise form suite. Every feature below is part of the product today.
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
          <div className="space-y-14">
            {GROUPS.map((group) => (
              <div key={group.eyebrow}>
                <SectionHeading eyebrow={group.eyebrow} title={group.title} />
                <div className="mt-6 grid gap-x-10 gap-y-0 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <div key={item.title} className="flex gap-4 border-t border-line py-5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">{item.title}</h2>
                        <p className="mt-1 text-[12px] leading-6 text-muted">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section className="pb-20">
          <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <SectionHeading
                eyebrow="On the roadmap"
                title="Clear about what is next."
                description="These capabilities are planned but not available yet. They are not part of the current plans or billing."
              />
              <Badge tone="warning">Coming soon</Badge>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COMING_SOON.map((item) => (
                <div key={item.title} className="rounded-xl border border-line bg-canvas/40 p-4">
                  <item.icon className="h-4 w-4 text-faint" />
                  <h3 className="mt-3 text-[12.5px] font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{item.text}</p>
                </div>
              ))}
            </div>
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
              {[
                { icon: Gauge, title: "Plans are real", text: "Free, Pro, and Business entitlements are stored in the database and enforced on the server. Usage is aggregated from actual records." },
                { icon: LockKeyhole, title: "Access is explicit", text: "Every private API handler verifies the signed session and form ownership. Public routes expose published forms only." },
                { icon: Layers, title: "Templates stay editable", text: "Start from a template and every question, option, and setting remains yours to change." },
              ].map((detail) => (
                <div key={detail.title}>
                  <detail.icon className="h-5 w-5 text-brand" />
                  <h3 className="mt-3 text-[13.5px] font-semibold text-ink">{detail.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-muted">{detail.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-[12px] text-muted">
              Looking for a starting point? <Link href="/templates" className="font-medium text-brand-strong underline decoration-line-strong underline-offset-4 dark:text-brand">Browse the template library</Link>.
            </p>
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
