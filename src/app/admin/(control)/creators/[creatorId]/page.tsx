import Link from "next/link";
import { notFound } from "next/navigation";
import { adminData } from "@/lib/admin-data";
import { usageFor } from "@/lib/usage";
import { CreatorEditor } from "@/components/admin/AdminEditors";
import { PlanAssignment } from "@/components/admin/PlanAssignment";
import { AdminTable } from "@/components/admin/AdminTable";
import {
  Badge,
  PageHeader,
  Panel,
  Progress,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ArrowLeft, ArrowUpRight, Activity, CreditCard, Mail } from "lucide-react";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "forms", label: "Forms" },
  { id: "responses", label: "Responses" },
  { id: "activity", label: "Activity" },
];

const USAGE_FIELDS = [
  { key: "forms", label: "Forms" },
  { key: "publishedForms", label: "Published forms" },
  { key: "monthlyResponses", label: "Responses this month" },
  { key: "storedResponses", label: "Stored responses" },
  { key: "storageBytes", label: "Cover storage" },
] as const;

export default async function CreatorDetail({
  params,
  searchParams,
}: {
  params: Promise<{ creatorId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { creatorId } = await params;
  const { tab = "overview" } = await searchParams;
  const { creators, allForms, allResponses, allAnswers, events } = await adminData();
  const creator = creators.find((m) => m.id === creatorId);
  if (!creator) notFound();

  const forms = allForms.filter((f) => f.ownerId === creator.id);
  const ids = new Set(forms.map((f) => f.id));
  const responses = allResponses.filter((r) => ids.has(r.formId));
  const activity = events.filter((e) => e.actorId === creator.id).slice(0, 12);
  const { usage, limits } = await usageFor(creator.id);

  return (
    <div className="space-y-5">
      <Link
        href="/admin/creators"
        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All creators
      </Link>

      <PageHeader
        eyebrow="Platform / Creators"
        title={creator.name}
        description={creator.email}
        actions={
          <>
            <StatusBadge status={creator.suspendedAt ? "suspended" : "active"} />
            <Badge tone="brand" className="capitalize">{creator.planId} plan</Badge>
          </>
        }
      />

      <div className="flex gap-1 border-b border-line">
        {TABS.map((item) => (
          <Link
            key={item.id}
            href={`/admin/creators/${creator.id}?tab=${item.id}`}
            className={
              tab === item.id
                ? "border-b-2 border-brand px-3 py-2 text-[12px] font-semibold text-brand-strong dark:text-brand"
                : "border-b-2 border-transparent px-3 py-2 text-[12px] font-medium text-muted hover:text-ink"
            }
          >
            {item.label}
          </Link>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <Panel title="Plan usage" description="Server-enforced entitlements for this account">
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {USAGE_FIELDS.map((field) => {
                  const value = usage[field.key];
                  const max = limits[field.key];
                  const ratio = max > 0 ? value / max : 0;
                  return (
                    <div key={field.key}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11.5px] text-muted">{field.label}</span>
                        <span className="text-[11px] tabular-nums text-ink">
                          {field.key === "storageBytes"
                            ? `${(value / 1048576).toFixed(1)} MB`
                            : value}
                          <span className="text-faint">
                            {" / "}
                            {field.key === "storageBytes"
                              ? `${(max / 1048576).toFixed(0)} MB`
                              : max}
                          </span>
                        </span>
                      </div>
                      <Progress
                        className="mt-1.5"
                        value={ratio}
                        tone={ratio >= 1 ? "danger" : ratio >= 0.85 ? "warning" : "brand"}
                      />
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel
              title="Recent forms"
              description={`${forms.length} form${forms.length === 1 ? "" : "s"} owned`}
              flush
              actions={
                <Link href={`/admin/creators/${creator.id}?tab=forms`} className="text-[11.5px] font-medium text-brand-strong hover:underline dark:text-brand">
                  View all
                </Link>
              }
            >
              {forms.length ? (
                <Table minWidth="min-w-[520px]">
                  <thead>
                    <tr>
                      <Th>Form</Th>
                      <Th>Status</Th>
                      <Th align="right">Responses</Th>
                      <Th>Updated</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {forms.slice(0, 5).map((form) => (
                      <Tr key={form.id}>
                        <Td>
                          <Link href={`/admin/forms/${form.id}`} className="block max-w-[220px] truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                            {form.title}
                          </Link>
                        </Td>
                        <Td><StatusBadge status={form.status} /></Td>
                        <Td align="right" className="tabular-nums text-muted">
                          {responses.filter((r) => r.formId === form.id).length}
                        </Td>
                        <Td className="whitespace-nowrap text-[11.5px] text-muted">{formatDate(form.updatedAt)}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="px-5 py-10 text-center text-[12px] text-muted">No forms yet.</div>
              )}
            </Panel>

            <Panel title="Recent responses" description="Latest submissions across this account" flush>
              {responses.length ? (
                <ul className="divide-y divide-line">
                  {responses.slice(0, 5).map((response) => (
                    <li key={response.id}>
                      <Link
                        href={`/admin/responses/${response.id}`}
                        className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-subtle/60 sm:px-5"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] font-medium text-ink">
                            {forms.find((f) => f.id === response.formId)?.title ?? "Deleted form"}
                          </span>
                          <span className="block truncate text-[10px] text-faint">
                            {response.respondentEmail ?? "Anonymous"}
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] text-faint">{formatDateTime(response.submittedAt)}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0 text-faint" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-5 py-10 text-center text-[12px] text-muted">No responses yet.</div>
              )}
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel title="Account details">
              <dl className="space-y-3 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Creator ID</dt>
                  <dd className="font-mono text-[10.5px] text-ink">{creator.id.slice(0, 12)}…</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Joined</dt>
                  <dd className="text-ink">{formatDate(creator.createdAt)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-muted"><Mail className="h-3 w-3" /> Email</dt>
                  <dd className="max-w-[190px] truncate text-ink">{creator.email}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-muted"><CreditCard className="h-3 w-3" /> Plan</dt>
                  <dd className="capitalize text-ink">{creator.planId}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-muted"><Activity className="h-3 w-3" /> State</dt>
                  <dd className="text-ink">{creator.suspendedAt ? "Suspended" : "Active"}</dd>
                </div>
              </dl>
            </Panel>
            <Panel title="Plan assignment" description="Change the creator's entitlements">
              <PlanAssignment creatorId={creator.id} current={creator.planId} />
            </Panel>
            <CreatorEditor
              creator={{ id: creator.id, name: creator.name, email: creator.email, suspended: !!creator.suspendedAt }}
            />
          </div>
        </div>
      )}

      {tab === "forms" && (
        <AdminTable
          columns={["Form", "Status", "Responses", "Created", "Updated"]}
          rows={forms.map((form) => ({
            id: form.id,
            href: `/admin/forms/${form.id}`,
            status: form.status,
            cells: [
              form.title,
              form.status,
              String(responses.filter((r) => r.formId === form.id).length),
              formatDate(form.createdAt),
              formatDate(form.updatedAt),
            ],
          }))}
          actionKind="forms"
          filters={{ label: "status", values: ["draft", "published", "archived"] }}
        />
      )}

      {tab === "responses" && (
        <AdminTable
          columns={["Form", "Respondent", "Submitted", "Answers"]}
          rows={responses.map((response) => ({
            id: response.id,
            href: `/admin/responses/${response.id}`,
            cells: [
              forms.find((f) => f.id === response.formId)?.title ?? "Deleted form",
              response.respondentEmail ?? "Anonymous",
              formatDateTime(response.submittedAt),
              String(allAnswers.filter((a) => a.responseId === response.id).length),
            ],
          }))}
          actionKind="responses"
        />
      )}

      {tab === "activity" && (
        <Panel title="Activity" description="Events recorded for this creator" flush>
          {activity.length ? (
            <ul className="divide-y divide-line">
              {activity.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-3 px-4 py-2.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-medium text-ink">
                      {event.eventType.replaceAll(".", " · ")}
                    </p>
                    <p className="text-[10px] text-faint">
                      {event.actorType} · {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                  <Badge tone={event.result === "success" ? "success" : "danger"}>{event.result}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center text-[12px] text-muted">No recorded activity.</div>
          )}
        </Panel>
      )}
    </div>
  );
}

export const metadata = { title: "Creator detail" };
