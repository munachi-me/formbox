import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { ContactForm } from "@/components/ContactForm";
import { Eyebrow, Section } from "@/components/marketing";
import { ArrowUpRight, Mail, MessageSquare, ShieldCheck } from "lucide-react";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-20 pt-14 sm:pt-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-start">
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
                Have a question, an idea, or feedback? Send a message below. It goes straight to the FormBox contact inbox.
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

              <div className="mt-6 rounded-xl border border-line bg-canvas/50 p-4">
                <p className="text-[11px] font-semibold text-ink">What happens after you send?</p>
                <p className="mt-1 text-[11px] leading-5 text-muted">
                  Messages are stored in the FormBox inbox for administrator review. Email delivery is not configured in this release, so response times may vary. For a direct reply, use the email address above.
                </p>
              </div>
            </div>

            <ContactForm />
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-5">
            <div>
              <p className="text-[12px] font-semibold text-ink">Prefer to try it first?</p>
              <p className="mt-0.5 text-[11.5px] text-muted">Create a form, publish it, and collect real responses in a few minutes.</p>
            </div>
            <div className="flex gap-2">
              <Link href="/register" className="inline-flex h-9 items-center rounded-lg bg-brand px-3 text-[12px] font-medium text-brand-contrast hover:bg-brand-hover">
                Create a free account
              </Link>
              <Link href="/templates" className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-[12px] font-medium text-ink hover:bg-subtle">
                Browse templates
              </Link>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
