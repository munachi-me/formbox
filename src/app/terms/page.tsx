import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { Section } from "@/components/marketing";

export const metadata = { title: "Terms" };

const SECTIONS = [
  {
    title: "Your account",
    body: "Use accurate account information and keep your credentials secure. You are responsible for forms created through your account and for the content you collect with them.",
  },
  {
    title: "Your forms and content",
    body: "You control the forms and responses you collect. Do not use FormBox to collect unlawful content, harass others, send spam, or request sensitive information without a lawful basis and appropriate notice.",
  },
  {
    title: "Availability and pricing",
    body: "FormBox is free during its initial release. No subscription or payment processing is offered. Plan capacities are enforced by the server; existing data is never deleted automatically to enforce a limit.",
  },
  {
    title: "Questions",
    body: "See the privacy summary or contact us. This page is a product-use summary, not a negotiated enterprise agreement.",
  },
];

export default function Terms() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-20 pt-14 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
                Terms
              </p>
              <p className="mt-2 text-[11.5px] leading-5 text-muted">
                Service summary · Updated December 9, 2026
              </p>
              <nav className="mt-6 hidden space-y-2 border-l border-line pl-4 lg:block">
                {SECTIONS.map((section, i) => (
                  <a
                    key={section.title}
                    href={`#section-${i}`}
                    className="block text-[12px] text-muted transition-colors hover:text-ink"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </aside>
            <div className="max-w-2xl">
              <h1 className="text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[44px]">
                Using FormBox
              </h1>
              <p className="mt-4 text-[13px] leading-6 text-muted">
                A plain-language summary of how the service works today. It is not legal advice.
              </p>
              <div className="mt-10 space-y-9">
                {SECTIONS.map((section, i) => (
                  <section key={section.title} id={`section-${i}`} className="scroll-mt-24">
                    <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {section.title}
                    </h2>
                    <p className="mt-2 text-[13px] leading-7 text-muted">{section.body}</p>
                  </section>
                ))}
                <section className="rounded-xl border border-line bg-surface p-5">
                  <p className="text-[12.5px] leading-6 text-muted">
                    Read the{" "}
                    <Link href="/privacy" className="text-brand-strong underline underline-offset-4 dark:text-brand">
                      privacy summary
                    </Link>{" "}
                    or{" "}
                    <Link href="/contact" className="text-brand-strong underline underline-offset-4 dark:text-brand">
                      contact us
                    </Link>
                    .
                  </p>
                </section>
              </div>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
