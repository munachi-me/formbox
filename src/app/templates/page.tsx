import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, Section, SectionHeading } from "@/components/marketing";
import { TemplateShowcase } from "@/components/TemplateShowcase";
import { getCurrentUser } from "@/lib/auth";
import { TEMPLATES } from "@/lib/templates";

export const metadata = { title: "Templates" };

export default async function Templates() {
  const user = await getCurrentUser();

  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-12 pt-14 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>Template library</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              A head start for{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                every idea
              </span>
              .
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-7 text-muted">
              Real, editable structures built from the same twelve question types. Choose one and
              make it yours.
            </p>
          </div>
        </Section>

        <Section className="pb-20">
          <TemplateShowcase templates={TEMPLATES} signedIn={!!user} />
        </Section>

        <Section className="pb-20">
          <SectionHeading
            align="center"
            eyebrow="Built in"
            title="Twelve question types. One consistent canvas."
            description="Short and long text, choice, dropdown, email, number, phone, date, rating, linear scale, and yes/no."
          />
        </Section>

        <Section className="pb-20">
          <CtaBand />
        </Section>
      </main>
      <Footer />
    </>
  );
}
