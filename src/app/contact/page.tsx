import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { Eyebrow, Section } from "@/components/marketing";
import { ArrowUpRight, Mail, MessageSquare, ShieldCheck } from "lucide-react";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-20 pt-14 sm:pt-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
            <div>
              <Eyebrow>Get in touch</Eyebrow>
              <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[50px]">
                Let&rsquo;s talk about{" "}
                <span className="font-serif font-normal italic text-brand-strong dark:text-brand">
                  forms
                </span>
                .
              </h1>
              <p className="mt-5 max-w-md text-[14px] leading-7 text-muted">
                Have a question, an idea, or feedback? We would love to hear it. Email opens your
                own mail app — no message is sent from this website.
              </p>
              <div className="mt-8 space-y-3">
                <a
                  href="mailto:munachinedu4jesus123@gmail.com"
                  className="lift flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-xs"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                    <Mail className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
                      Email
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-medium text-ink">
                      munachinedu4jesus123@gmail.com
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-faint" />
                </a>
                <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-subtle text-ink">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
                      Product feedback
                    </span>
                    <span className="mt-0.5 block text-[13px] font-medium text-ink">
                      Tell us what would make FormBox better.
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-subtle text-ink">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
                      Privacy
                    </span>
                    <span className="mt-0.5 block text-[13px] font-medium text-ink">
                      Account and data questions are welcome.
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-8">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                Prefer to try it first?
              </p>
              <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-ink">
                Start with a free account.
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                Create a form, publish it, and collect real responses in a few minutes. No credit
                card and no sales call.
              </p>
              <Link
                href="/register"
                className="mt-6 flex h-10 items-center justify-center rounded-lg bg-brand text-[13px] font-medium text-brand-contrast transition-colors hover:bg-brand-hover"
              >
                Create a free account
              </Link>
              <Link
                href="/login"
                className="mt-2 flex h-10 items-center justify-center rounded-lg border border-line text-[13px] font-medium text-ink transition-colors hover:bg-subtle"
              >
                Log in
              </Link>
              <p className="mt-6 border-t border-line pt-4 text-[11px] leading-5 text-faint">
                FormBox is free during its initial release. Features and availability may change as
                the service evolves.
              </p>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
