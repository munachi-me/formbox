import Link from "next/link";
import { notFound } from "next/navigation";
import { adminData } from "@/lib/admin-data";
import { AdminDeleteResponse } from "@/components/admin/AdminDeleteResponse";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { displayAnswer } from "@/lib/answers";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, ArrowUpRight, FileText } from "lucide-react";

export default async function ResponseDetail({ params }: { params: Promise<{ responseId: string }> }) {
  const { responseId } = await params;
  const { creators, allForms, allResponses, allAnswers } = await adminData();
  const response = allResponses.find((r) => r.id === responseId);
  if (!response) notFound();

  const form = allForms.find((f) => f.id === response.formId);
  const owner = creators.find((m) => m.id === form?.ownerId);
  const answers = allAnswers.filter((a) => a.responseId === response.id);

  return (
    <div className="space-y-5">
      <Link
        href="/admin/responses"
        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All responses
      </Link>

      <PageHeader
        eyebrow="Platform / Responses"
        title="Response detail"
        description={`${form?.title ?? "Deleted form"} · submitted ${formatDateTime(response.submittedAt)}`}
        actions={<AdminDeleteResponse id={response.id} />}
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Answers" description={`${answers.length} recorded answer${answers.length === 1 ? "" : "s"}`} flush>
          {answers.length ? (
            <ul className="divide-y divide-line">
              {answers.map((answer) => (
                <li key={answer.id} className="px-4 py-3.5 sm:px-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">
                    {answer.questionSnapshot.title}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-6 text-ink">
                    {displayAnswer(answer.answerValue)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center text-[12px] text-muted">No answers recorded.</div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="Submission metadata">
            <dl className="space-y-3 text-[12px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Respondent</dt>
                <dd className="max-w-[200px] truncate text-ink">{response.respondentEmail ?? "Anonymous"}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Submitted</dt>
                <dd className="text-right text-ink">{formatDateTime(response.submittedAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Response ID</dt>
                <dd className="font-mono text-[10.5px] text-ink">{response.id.slice(0, 16)}…</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Form</dt>
                <dd className="text-right text-ink">
                  {form ? (
                    <Link href={`/admin/forms/${form.id}`} className="inline-flex items-center gap-1 text-brand-strong hover:underline dark:text-brand">
                      {form.title} <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ) : (
                    "Deleted"
                  )}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Owner">
            {owner ? (
              <div>
                <p className="text-[12.5px] font-semibold text-ink">{owner.name}</p>
                <p className="truncate text-[11px] text-muted">{owner.email}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Badge tone="brand" className="capitalize">{owner.planId}</Badge>
                  <Badge tone={owner.suspendedAt ? "danger" : "success"} dot>
                    {owner.suspendedAt ? "Suspended" : "Active"}
                  </Badge>
                </div>
                <Link
                  href={`/admin/creators/${owner.id}`}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-brand-strong hover:underline dark:text-brand"
                >
                  Open creator <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <p className="text-[12px] text-muted">No owner available.</p>
            )}
          </Panel>

          {form && (
            <Link
              href={`/admin/forms/${form.id}`}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-[12px] font-medium text-ink shadow-xs transition-colors hover:border-line-strong"
            >
              <FileText className="h-4 w-4 text-muted" /> Open form record
              <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-faint" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export const metadata = { title: "Response detail" };
