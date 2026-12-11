import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, Section, SectionHeading } from "@/components/marketing";
import { Badge, ButtonLink } from "@/components/ui";
import { getPublicTemplates } from "@/lib/template-library";
import { TEMPLATE_CATEGORIES } from "@/lib/templates";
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

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Education: GraduationCap,
  Business: Briefcase,
  Events: CalendarDays,
  "Research & Surveys": ClipboardList,
  "Human Resources": Users,
  "Community & Organizations": HeartHandshake,
  "Healthcare & Wellness": HeartPulse,
  "Personal & General": Sparkles,
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Use cases",
  description: "See how individuals, teams, schools, and organizations use FormBox templates to collect structured responses.",
};

export default async function UseCases() {
  const templates = await getPublicTemplates();

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-12 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>Use cases</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              One form builder.{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">Many kinds of work</span>.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[14px] leading-7 text-muted">
              Start with a template that matches the job, then edit the questions to fit your process. Every template is free to copy.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/templates" size="lg">Browse all templates <ArrowRight className="h-4 w-4" /></ButtonLink>
              <ButtonLink href="/register" size="lg" variant="outline">Create a free account</ButtonLink>
            </div>
          </div>
        </Section>

        <Section className="pb-16">
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-strong dark:text-brand">For individuals</p>
              <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-ink">Personal projects, without the spreadsheet.</h2>
              <p className="mt-2 text-[12.5px] leading-6 text-muted">Collect RSVPs, feedback, applications, and requests with a link that feels finished.</p>
              <ul className="mt-4 space-y-2 text-[12px] text-muted">
                {["Event RSVPs and guest lists", "Personal feedback and testimonials", "Simple contact and inquiry forms"].map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-strong dark:text-brand">For teams and organizations</p>
              <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-ink">A consistent intake layer for every process.</h2>
              <p className="mt-2 text-[12.5px] leading-6 text-muted">Use the same structure for hiring, research, customer feedback, and internal requests.</p>
              <ul className="mt-4 space-y-2 text-[12px] text-muted">
                {["Job applications and screening", "Customer and employee feedback", "Event, program, and volunteer registration"].map((item) => (
                  <li key={item} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        <Section className="pb-20">
          <SectionHeading
            eyebrow="By category"
            title="Find the shape of the job."
            description="Each category contains real, editable templates. Open one to preview every question before you copy it."
          />
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {TEMPLATE_CATEGORIES.map((category) => {
              const categoryTemplates = templates.filter((template) => template.category === category);
              if (!categoryTemplates.length) return null;
              const Icon = CATEGORY_ICONS[category] ?? LayoutTemplate;
              return (
                <div key={category} className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                      <Icon className="h-4 w-4" />
                    </span>
                    <Badge tone="outline">{categoryTemplates.length} templates</Badge>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-ink">{category}</h3>
                  <div className="mt-3 divide-y divide-line border-y border-line">
                    {categoryTemplates.slice(0, 3).map((template) => (
                      <Link key={template.id} href={`/templates/${template.slug}`} className="group flex items-center justify-between gap-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-medium text-ink group-hover:text-brand-strong">{template.name}</span>
                          <span className="block text-[10px] text-faint">{template.questions.length} questions</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-brand-strong" />
                      </Link>
                    ))}
                  </div>
                  <Link href={`/templates?category=${encodeURIComponent(category)}`} className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-strong dark:text-brand">
                    Browse {category} <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              );
            })}
          </div>
        </Section>

        <Section className="pb-20"><CtaBand /></Section>
      </main>
      <Footer />
    </>
  );
}
