import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { questions } from "@/db/schema";
import { adminData } from "@/lib/admin-data";
import { FormEditor } from "@/components/admin/AdminEditors";
import {
  Badge,
  ButtonLink,
  PageHeader,
  Panel,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ArrowLeft, ArrowUpRight, ExternalLink, MessageSquare, UserRound } from "lucide-react";

export default async function FormDetail({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = await params;
  const { creators, allForms, allResponses, allAnswers } = await adminData();
  const form = allForms.find((f) => f.id === formId);
  if (!form) notFound();

  const owner = creators.find((m) => m.id === form.ownerId);
  const responses = allResponses.filter((r) => r.formId === form.id);
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.formId, form.id))
    .orderBy(asc(questions.position));

  return (
    <div className="space-y-5">
      <Link
        href="/admin/forms"
        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All forms
      </Link>

      <PageHeader
        eyebrow="Platform / Forms"
        title={form.title}
        description={form.description || "No description provided."}
        actions={
          <>
            <StatusBadge status={form.status} />
            {form.status === "published" && (
              <ButtonLink href={`/f/${form.slug}`} target="_blank" variant="outline">
                <ExternalLink className="h-4 w-4" /> Public form
              </ButtonLink>
            )}
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Panel title="Form details">
            <dl className="grid gap-x-6 gap-y-3 text-[12px] sm:grid-cols-2">
              <div>
                <dt className="text-faint">Slug</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-ink">/f/{form.slug}</dd>
              </div>
              <div>
                <dt className="text-faint">Form ID</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-ink">{form.id.slice(0, 16)}…</dd>
              </div>
              <div>
                <dt className="text-faint">Created</dt>
                <dd className="mt-0.5 text-ink">{formatDate(form.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-faint">Last updated</dt>
                <dd className="mt-0.5 text-ink">{formatDate(form.updatedAt)}</dd>
              </div>
              <div>
                <dt className="text-faint">Responses</dt>
                <dd className="mt-0.5 tabular-nums text-ink">{responses.length}</dd>
              </div>
              <div>
                <dt className="text-faint">Cover image</dt>
                <dd className="mt-0.5 text-ink">
                  {form.coverKey ? `${((form.coverSize ?? 0) / 1024).toFixed(1)} KB` : "None"}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Questions" description={`${qs.length} question${qs.length === 1 ? "" : "s"}`} flush>
            {qs.length ? (
              <ul className="divide-y divide-line">
                {qs.map((q, i) => (
                  <li key={q.id} className="px-4 py-3 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 font-mono text-[10px] text-faint">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12px] font-medium text-ink">
                            {q.title}
                            {q.required && <span className="ml-1 text-danger">*</span>}
                          </p>
                          {q.options.length > 0 && (
                            <p className="mt-0.5 truncate text-[10.5px] text-muted">
                              {q.options.join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge tone="neutral">{q.type.replaceAll("_", " ")}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-5 py-10 text-center text-[12px] text-muted">No questions.</div>
            )}
          </Panel>

          <Panel
            title="Recent responses"
            description={`${responses.length} total`}
            flush
            actions={<MessageSquare className="h-3.5 w-3.5 text-faint" />}
          >
            {responses.length ? (
              <Table minWidth="min-w-[560px]">
                <thead>
                  <tr>
                    <Th>Respondent</Th>
                    <Th>Submitted</Th>
                    <Th>Answers</Th>
                    <Th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {responses.slice(0, 6).map((response) => (
                    <Tr key={response.id}>
                      <Td>
                        <Link href={`/admin/responses/${response.id}`} className="font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                          {response.respondentEmail ?? "Anonymous"}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-muted">
                        {formatDateTime(response.submittedAt)}
                      </Td>
                      <Td className="tabular-nums text-muted">
                        {allAnswers.filter((a) => a.responseId === response.id).length}
                      </Td>
                      <Td>
                        <Link href={`/admin/responses/${response.id}`} className="text-faint hover:text-ink">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <div className="px-5 py-10 text-center text-[12px] text-muted">No responses yet.</div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Owner" description="Account that owns this form">
            {owner ? (
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                  <UserRound className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{owner.name}</p>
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
              </div>
            ) : (
              <p className="text-[12px] text-muted">The owning account no longer exists.</p>
            )}
          </Panel>
          <FormEditor
            form={{ id: form.id, title: form.title, description: form.description, status: form.status }}
          />
        </div>
      </div>
    </div>
  );
}

export const metadata = { title: "Form detail" };
