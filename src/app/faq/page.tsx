import Link from "next/link";
import { Footer, Navbar } from "@/components/Chrome";
import { CtaBand, Eyebrow, FaqList, Section, SectionHeading } from "@/components/marketing";
import { ButtonLink } from "@/components/ui";
import { ArrowRight, MessageSquare } from "lucide-react";

export const metadata = {
  title: "FAQ",
  description: "Answers about FormBox plans, limits, templates, responses, exports, privacy, and accounts.",
};

const GENERAL = [
  { q: "What is FormBox?", a: "FormBox is a form builder for creating forms, sharing a public link, and managing the responses. It includes a visual builder, twelve question types, templates, response management, CSV export, and basic analytics." },
  { q: "Do respondents need an account?", a: "No. Published forms live at a public link and can be answered by anyone. Form owners need an account to build forms and read responses." },
  { q: "Is FormBox mobile friendly?", a: "Yes. The public form is designed for small screens first, and the dashboard, tables, and builder adapt to tablet and mobile widths." },
  { q: "Does FormBox have a dark theme?", a: "Yes. Use the theme control in the navigation to switch between light and dark. The choice is stored in your browser." },
];

const PLANS = [
  { q: "What plans are available?", a: "There are three plan definitions: Free, Pro, and Business. Every plan has server-enforced limits for forms, published forms, questions, monthly responses, retained responses, and storage." },
  { q: "Can I upgrade or pay today?", a: "Not through checkout. Pro and Business are defined and enforced, but there is no payment provider in this release. Only a separately authenticated administrator can assign a plan." },
  { q: "What happens when I reach a limit?", a: "Existing data stays available. New quota-consuming actions — creating a form, publishing another, adding questions, or accepting new responses — stop until usage resets or you free up space by deleting records." },
  { q: "Are older responses deleted automatically?", a: "No. Retained responses are never deleted to enforce a limit. You stay in control of what is removed." },
  { q: "Where can I see my usage?", a: "The dashboard shows forms, published forms, monthly responses, and storage against your current plan. The account plan page shows the full entitlement list." },
];

const DATA = [
  { q: "Where is my data stored?", a: "Forms and responses are stored in PostgreSQL. Private routes verify the signed session and form ownership before returning data." },
  { q: "Can I export responses?", a: "Yes. CSV export is included on every plan. The export uses the original question labels and answer values." },
  { q: "Can I delete responses or forms?", a: "Yes. You can delete individual responses and delete forms you own. Deleting a form removes its questions and responses." },
  { q: "Who can see my forms?", a: "Only you can see private form data. A form becomes publicly readable only after you publish it. Platform administrators have separate access for operation and support." },
  { q: "How do I delete my account?", a: "Account deletion is not exposed as a self-service action in this release. Use the contact form or email the team to request account deletion." },
];

const TEMPLATES = [
  { q: "Are templates free?", a: "Yes. Every published template can be previewed and copied into your workspace for free. You can edit every question and setting after copying." },
  { q: "What happens when I use a template?", a: "FormBox creates a new form in your account using the template's questions and description. The new form is independent of the template, so your edits do not change the library copy." },
  { q: "Can I use a template without an account?", a: "You can preview any template without an account. Copying one requires a free account so the form has an owner." },
];

const SUPPORT = [
  { q: "Does the contact form send email?", a: "No. Messages are stored in the FormBox contact inbox for administrator review. Email delivery is not configured in this release. You can also use the direct email address on the contact page." },
  { q: "Are file uploads supported?", a: "Not yet. File uploads, conditional logic, advanced analytics, custom themes, branding removal, and team workspaces are on the roadmap and are not part of the current plans." },
  { q: "How do I report a problem?", a: "Use the contact form and include the form name, what you expected, and what happened. Do not include passwords or other sensitive credentials." },
];

export default function FaqPage() {
  return (
    <>
      <Navbar />
      <main>
        <Section className="pb-12 pt-14 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>FAQ</Eyebrow>
            <h1 className="mt-5 text-balance text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[52px]">
              Questions,{" "}
              <span className="font-serif font-normal italic text-brand-strong dark:text-brand">answered</span>.
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-7 text-muted">
              Straight answers about plans, limits, data, templates, and what is available today.
            </p>
          </div>
        </Section>

        <Section className="pb-20">
          <div className="grid gap-12 lg:grid-cols-[0.62fr_1.38fr] lg:items-start">
            <div className="lg:sticky lg:top-24">
              <SectionHeading eyebrow="Start here" title="The short version." description="No hidden checkout, no imaginary features, and no surprise deletion." />
              <div className="mt-5 rounded-xl border border-line bg-surface p-4 shadow-xs">
                <div className="flex items-center gap-2 text-[11px] font-medium text-ink"><MessageSquare className="h-3.5 w-3.5 text-brand-strong" /> Still need help?</div>
                <p className="mt-1.5 text-[11.5px] leading-5 text-muted">Send a message and it will land in the FormBox contact inbox.</p>
                <ButtonLink href="/contact" variant="outline" className="mt-3 w-full">Contact FormBox <ArrowRight className="h-3.5 w-3.5" /></ButtonLink>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-faint">
                For plan limits in detail, see <Link href="/pricing" className="font-medium text-ink underline underline-offset-4">pricing</Link>.
              </p>
            </div>

            <div className="space-y-10">
              {[
                { title: "General", items: GENERAL },
                { title: "Plans and limits", items: PLANS },
                { title: "Data and privacy", items: DATA },
                { title: "Templates", items: TEMPLATES },
                { title: "Support", items: SUPPORT },
              ].map((group) => (
                <div key={group.title}>
                  <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-brand-strong dark:text-brand">{group.title}</h2>
                  <div className="mt-3"><FaqList items={group.items} /></div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section className="pb-20"><CtaBand /></Section>
      </main>
      <Footer />
    </>
  );
}
