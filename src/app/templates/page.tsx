import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, Section, SectionHeading } from "@/components/marketing";
import { PublicTemplateGallery } from "@/components/PublicTemplateGallery";
import { getCurrentUser } from "@/lib/auth";
import { getPublicTemplates } from "@/lib/template-library";
import { TEMPLATE_CATEGORIES } from "@/lib/templates";

export const metadata = {
  title: "Templates",
  description: "Browse 70 free, editable form templates for education, business, events, research, HR, community, wellness, and personal use.",
};

export default async function Templates({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, user, templates] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getPublicTemplates(),
  ]);
  const categoryCount = TEMPLATE_CATEGORIES.filter((item) => templates.some((template) => template.category === item)).length;

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-10 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>Template library</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              Start with a form that{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                already works
              </span>
              .
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[14px] leading-7 text-muted">
              {templates.length} free, editable templates across {categoryCount} categories. Preview the real questions, copy one to your workspace, and make it yours.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-muted">
              <span><strong className="font-semibold text-ink">{templates.length}</strong> templates</span>
              <span className="h-1 w-1 rounded-full bg-line-strong" />
              <span><strong className="font-semibold text-ink">{categoryCount}</strong> categories</span>
              <span className="h-1 w-1 rounded-full bg-line-strong" />
              <span>Free to copy</span>
              <span className="h-1 w-1 rounded-full bg-line-strong" />
              <span>No credit card</span>
            </div>
          </div>
        </Section>

        <Section className="pb-20">
          <PublicTemplateGallery templates={templates} signedIn={!!user} initialCategory={category ?? "All"} />
        </Section>

        <Section className="pb-20">
          <SectionHeading
            align="center"
            eyebrow="How it works"
            title="Preview. Copy. Make it yours."
            description="No blank-page anxiety and no lock-in. Every template is a normal FormBox form once you copy it."
          />
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {[
              { step: "01", title: "Find the right structure", body: "Filter by category, search by use case, or start with a featured template." },
              { step: "02", title: "Preview the real questions", body: "See exactly what respondents will see before you create anything." },
              { step: "03", title: "Copy and customise", body: "Every question, option, and setting is editable in the builder. Publish when ready." },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-brand-strong">{item.step}</span>
                <h3 className="mt-3 text-[14px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-6 text-muted">{item.body}</p>
              </div>
            ))}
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
