import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Section } from "@/components/marketing";
import { TemplatePreview } from "@/components/TemplatePreview";
import { TemplateUsePanel } from "@/components/TemplateUsePanel";
import { Badge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getPublicTemplateBySlug, getRelatedTemplates } from "@/lib/template-library";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  LayoutTemplate,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = await getPublicTemplateBySlug(slug);
  if (!template) return { title: "Template not found" };
  return { title: template.name, description: template.description };
}

export default async function TemplateDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [template, user] = await Promise.all([getPublicTemplateBySlug(slug), getCurrentUser()]);
  if (!template) notFound();

  const related = await getRelatedTemplates(template.category, template.slug, 3);
  const Icon = ICONS[template.icon] ?? LayoutTemplate;
  const questionTypes = Array.from(new Set(template.questions.map((question) => question.type)));

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-8 pt-8 sm:pt-10">
          <Link href="/templates" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> All templates
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
              <Icon className="h-5 w-5" />
            </span>
            <Badge tone="neutral">{template.category}</Badge>
            {template.featured && <Badge tone="warning">Featured</Badge>}
            <span className="text-[11px] text-faint">{template.questions.length} questions</span>
          </div>
          <div className="mt-5 max-w-3xl">
            <h1 className="text-balance text-[34px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[46px]">
              {template.name}
            </h1>
            <p className="mt-3 max-w-2xl text-[14px] leading-7 text-muted">{template.description}</p>
          </div>
        </Section>

        <Section className="pb-16">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <TemplatePreview
              title={template.name}
              description={template.description}
              questions={template.questions}
            />

            <aside className="space-y-4 lg:sticky lg:top-24">
              <TemplateUsePanel template={template} signedIn={!!user} />
              <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Template details</p>
                <dl className="mt-3 space-y-2.5 text-[11.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted">Best for</dt>
                    <dd className="max-w-[170px] text-right text-ink">{template.intendedUse || template.category}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Questions</dt>
                    <dd className="tabular-nums text-ink">{template.questions.length}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Question types</dt>
                    <dd className="tabular-nums text-ink">{questionTypes.length}</dd>
                  </div>
                  {template.useCount > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Used by creators</dt>
                      <dd className="tabular-nums text-ink">{template.useCount}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Added</dt>
                    <dd className="text-ink">{formatDate(template.addedAt)}</dd>
                  </div>
                </dl>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Includes</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {questionTypes.map((type) => (
                      <Badge key={type} tone="outline">{type.replaceAll("_", " ")}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </Section>

        {related.length > 0 && (
          <Section className="pb-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-brand-strong dark:text-brand">More in {template.category}</p>
                <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-ink">Related templates</h2>
              </div>
              <Link href="/templates" className="text-[12px] font-medium text-muted hover:text-ink">View all templates</Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {related.map((item) => {
                const RelatedIcon = ICONS[item.icon] ?? LayoutTemplate;
                return (
                  <Link key={item.id} href={`/templates/${item.slug}`} className="lift rounded-xl border border-line bg-surface p-4 shadow-xs">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                      <RelatedIcon className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-[13px] font-semibold text-ink">{item.name}</p>
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-muted">{item.description}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-faint">
                      {item.featured && <Star className="h-3 w-3 fill-amber-400 text-amber-500" />}
                      {item.questions.length} questions
                    </p>
                  </Link>
                );
              })}
            </div>
          </Section>
        )}

        <Section className="pb-20">
          <CtaBand />
        </Section>
      </main>
      <Footer />
    </>
  );
}
