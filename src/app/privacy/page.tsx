import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { Section } from "@/components/marketing";

export const metadata = { title: "Privacy" };

const SECTIONS = [
  {
    title: "Account data",
    body: "FormBox stores your name, email address, and a one-way password hash to operate your account. A signed, HttpOnly session cookie keeps you logged in. Sessions expire after seven days.",
  },
  {
    title: "Forms and submissions",
    body: "We store form questions, settings, submitted answers, optional respondent email addresses, submission times, and a one-way IP hash used for abuse prevention and submission limits. Form owners can see and export their responses. Public visitors can access published forms, not private responses.",
  },
  {
    title: "Storage and hosting",
    body: "Locally, data is stored in embedded PostgreSQL. A deployed instance stores data in its configured PostgreSQL provider and is served by its configured hosting provider. Operators of deployed instances are responsible for their own hosting and database privacy practices.",
  },
  {
    title: "Control",
    body: "You can delete forms and their responses, delete individual responses, and export response data as CSV. Account deletion through the administrator removes owned forms and responses.",
  },
];

export default function Privacy() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-20 pt-14 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
                Privacy
              </p>
              <p className="mt-2 text-[11.5px] leading-5 text-muted">
                Summary for this release · Updated December 9, 2026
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
                How FormBox handles data
              </h1>
              <p className="mt-4 text-[13px] leading-6 text-muted">
                This page is a transparent release summary, not legal advice. Review it with your
                legal counsel before a public launch.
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
                  <h2 className="text-[13px] font-semibold text-ink">Questions</h2>
                  <p className="mt-1.5 text-[12.5px] leading-6 text-muted">
                    For account or privacy questions,{" "}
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
