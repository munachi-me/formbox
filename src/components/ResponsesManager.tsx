"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Answer, Form, Response } from "@/db/schema";
import {
  Button,
  ButtonLink,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  Pagination,
  RowMenu,
  SearchInput,
  Select,
  StatCard,
  Table,
  Td,
  Th,
  Tr,
  buttonStyles,
} from "./ui";
import { SelectionActionPane, type SelectionAction } from "./SelectionActionPane";
import { useToast } from "./Toast";
import { displayAnswer } from "@/lib/answers";
import { formatDateTime } from "@/lib/utils";
import type { DateFormatPreference } from "@/lib/preferences-shared";
import type { ResponseStats } from "@/lib/responses";
import {
  ArrowLeft,
  CalendarDays,
  ChartNoAxesCombined,
  Clock,
  Download,
  Eye,
  Inbox,
  Loader2,
  MessageSquare,
  Trash2,
  User,
} from "lucide-react";

type Row = Response & { answers: Answer[] };

const PAGE_SIZE = 20;

export function ResponsesManager({
  form,
  initial,
  initialTotal,
  initialPage,
  initialPages,
  initialStats,
  timeZone = "UTC",
  dateFormat = "medium",
}: {
  form: Form;
  initial: Row[];
  initialTotal: number;
  initialPage: number;
  initialPages: number;
  initialStats: ResponseStats;
  timeZone?: string;
  dateFormat?: DateFormatPreference;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(initialPages);
  const [stats, setStats] = useState(initialStats);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [range, setRange] = useState("all");
  const [selected, setSelected] = useState<Row | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const firstRender = useRef(true);

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: String(PAGE_SIZE),
          search,
          sort,
          range,
          tz: timeZone,
        });
        const response = await fetch(`/api/forms/${form.id}/responses?${params}`, { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? "Could not load responses");
        setRows(data.responses ?? []);
        setTotal(Number(data.total ?? 0));
        setPages(Number(data.pages ?? 1));
        setPage(Number(data.page ?? 1));
        setStats(data.stats ?? initialStats);
      } catch (error) {
        toast(error instanceof Error ? error.message : "Could not load responses", "error");
      } finally {
        setLoading(false);
      }
    },
    [form.id, initialStats, range, search, sort, timeZone, toast]
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(() => void load(page), 260);
    return () => clearTimeout(timer);
  }, [load, page]);

  const allSelected = rows.length > 0 && rows.every((row) => checked.includes(row.id));
  const toggle = (id: string) =>
    setChecked((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]));

  async function exportSelected(ids: string[]) {
    if (!ids.length || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${form.id}/export?ids=${encodeURIComponent(ids.join(","))}`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not export responses");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${form.slug}-responses-selected.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast(`${ids.length} response${ids.length === 1 ? "" : "s"} exported`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not export responses", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteIds?.length || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${form.id}/responses`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: deleteIds }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not delete responses");
      const count = Number(data.deleted ?? deleteIds.length);
      toast(`${count} response${count === 1 ? "" : "s"} deleted`);
      setChecked((value) => value.filter((id) => !deleteIds.includes(id)));
      setSelected(null);
      setDeleteIds(null);
      await load(page);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not delete responses", "error");
    } finally {
      setBusy(false);
    }
  }

  const first = stats.earliest ? new Date(stats.earliest).getTime() : Date.now();
  const days = Math.max(1, Math.ceil((Date.now() - first) / 86_400_000));

  const cards = (
    <>
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-muted sm:hidden">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <Checkbox
            aria-label="Select all responses on this page"
            checked={allSelected}
            onChange={(event) =>
              setChecked(
                event.target.checked
                  ? [...new Set([...checked, ...rows.map((row) => row.id)])]
                  : checked.filter((id) => !rows.some((row) => row.id === id))
              )
            }
          />
          Select page
        </label>
        <span className="tabular-nums text-faint">{rows.length} responses</span>
      </div>
      <div className="grid gap-3 sm:hidden">
        {rows.map((response, index) => (
          <article key={response.id} className="rounded-xl border border-line bg-surface p-4 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <Checkbox
                aria-label={`Select response ${response.id}`}
                checked={checked.includes(response.id)}
                onChange={() => toggle(response.id)}
              />
              <RowMenu
                label={`Actions for response ${response.id}`}
                items={[
                  { label: "View response", icon: <Eye className="h-3.5 w-3.5" />, onSelect: () => setSelected(response) },
                  {
                    label: "Delete response",
                    icon: <Trash2 className="h-3.5 w-3.5" />,
                    onSelect: () => setDeleteIds([response.id]),
                    destructive: true,
                    separator: true,
                  },
                ]}
              />
            </div>
            <button onClick={() => setSelected(response)} className="mt-3 flex items-center gap-2 text-left">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle text-faint">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-medium text-ink">
                  {response.respondentEmail ?? `Response #${(page - 1) * PAGE_SIZE + index + 1}`}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-faint">
                  {formatDateTime(response.submittedAt, { timeZone, dateFormat })}
                </span>
              </span>
            </button>
            <button
              onClick={() => setSelected(response)}
              className="mt-3 line-clamp-2 w-full border-t border-line pt-3 text-left text-[11.5px] leading-5 text-muted"
            >
              {response.answers.slice(0, 2).map((answer) => displayAnswer(answer.answerValue)).join(" · ") ||
                "No answers recorded"}
            </button>
          </article>
        ))}
      </div>
    </>
  );

  const selectedRows = rows.filter((row) => checked.includes(row.id));
  const paneActions: SelectionAction[] = [];
  if (selectedRows.length === 1) {
    paneActions.push({
      key: "view",
      label: "View response",
      icon: <Eye className="h-3.5 w-3.5" />,
      onSelect: () => setSelected(selectedRows[0]),
    });
  }
  paneActions.push(
    {
      key: "export",
      label: selectedRows.length === 1 ? "Export response" : "Export selected",
      icon: <Download className="h-3.5 w-3.5" />,
      onSelect: () => exportSelected(checked),
    },
    {
      key: "delete",
      label: "Delete",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      destructive: true,
      onSelect: () => setDeleteIds(checked),
    }
  );

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard/forms"
          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All forms
        </Link>
        <PageHeader
          className="mt-3"
          eyebrow={`Forms / ${form.title}`}
          title="Responses"
          description="Read, search, and export every submission for this form."
          actions={
            <>
              <ButtonLink href={`/dashboard/forms/${form.id}/analytics`} variant="outline">
                <ChartNoAxesCombined className="h-4 w-4" /> Analytics
              </ButtonLink>
              <a href={`/api/forms/${form.id}/export`} download className={buttonStyles("primary", "md")}>
                <Download className="h-4 w-4" /> Export CSV
              </a>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total responses" value={stats.total} icon={<Inbox className="h-3.5 w-3.5" />} detail="All time" />
        <StatCard label="Today" value={stats.today} icon={<CalendarDays className="h-3.5 w-3.5" />} detail="Since midnight" tone="brand" />
        <StatCard label="Last 7 days" value={stats.week} icon={<MessageSquare className="h-3.5 w-3.5" />} detail="Rolling week" />
        <StatCard
          label="Daily average"
          value={(stats.total / days).toFixed(1)}
          icon={<Clock className="h-3.5 w-3.5" />}
          detail={`Across ${days} day${days === 1 ? "" : "s"}`}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search responses, emails, answers…"
          className="w-full sm:max-w-xs"
        />
        <div className="w-full shrink-0 sm:w-[150px]">
          <Select
            value={range}
            onChange={(event) => {
              setRange(event.target.value);
              setPage(1);
            }}
            className="w-full"
            aria-label="Date range"
          >
            <option value="all">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </Select>
        </div>
        <div className="w-full shrink-0 sm:w-[150px]">
          <Select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full"
            aria-label="Sort responses"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
            <Loader2 className="h-3 w-3 animate-spin" /> Updating
          </span>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={total || search || range !== "all" ? "No matching responses" : "No responses yet"}
          description={
            total || search || range !== "all"
              ? "Try another search, range, or sort."
              : "Publish your form and share the public link to start collecting responses."
          }
          action={
            total || search || range !== "all" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setRange("all");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : form.status === "published" ? (
              <ButtonLink href={`/f/${form.slug}`} target="_blank">
                Open public form
              </ButtonLink>
            ) : (
              <ButtonLink href={`/dashboard/forms/${form.id}/builder`}>Go to builder</ButtonLink>
            )
          }
        />
      ) : (
        <>
          {cards}
          <div className="hidden sm:block">
            <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              <Table minWidth="min-w-[720px]">
                <thead>
                  <tr>
                    <Th className="w-10">
                      <Checkbox
                        aria-label="Select visible responses"
                        checked={allSelected}
                        onChange={(event) =>
                          setChecked(
                            event.target.checked
                              ? [...new Set([...checked, ...rows.map((row) => row.id)])]
                              : checked.filter((id) => !rows.some((row) => row.id === id))
                          )
                        }
                      />
                    </Th>
                    <Th>Respondent</Th>
                    <Th>Submitted</Th>
                    <Th>Answer preview</Th>
                    <Th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((response, index) => (
                    <Tr key={response.id}>
                      <Td>
                        <Checkbox
                          aria-label={`Select response ${response.id}`}
                          checked={checked.includes(response.id)}
                          onChange={() => toggle(response.id)}
                        />
                      </Td>
                      <Td>
                        <button onClick={() => setSelected(response)} className="flex max-w-[260px] items-center gap-2 text-left">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle text-faint">
                            <User className="h-3 w-3" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                              {response.respondentEmail ?? `Response #${(page - 1) * PAGE_SIZE + index + 1}`}
                            </span>
                          </span>
                        </button>
                      </Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-muted">
                        {formatDateTime(response.submittedAt, { timeZone, dateFormat })}
                      </Td>
                      <Td className="max-w-[320px] truncate text-[11.5px] text-muted">
                        {response.answers.slice(0, 2).map((answer) => displayAnswer(answer.answerValue)).join(" · ") || "—"}
                      </Td>
                      <Td>
                        <RowMenu
                          label={`Actions for response ${response.id}`}
                          items={[
                            { label: "View response", icon: <Eye className="h-3.5 w-3.5" />, onSelect: () => setSelected(response) },
                            {
                              label: "Delete response",
                              icon: <Trash2 className="h-3.5 w-3.5" />,
                              onSelect: () => setDeleteIds([response.id]),
                              destructive: true,
                              separator: true,
                            },
                          ]}
                        />
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
              <div className="border-t border-line px-3 py-2.5">
                <Pagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
              </div>
            </div>
          </div>
          <div className="sm:hidden">
            <Pagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
          </div>
        </>
      )}

      <SelectionActionPane
        count={checked.length}
        actions={paneActions}
        onClear={() => setChecked([])}
        busy={busy}
        label={checked.length === 1 ? "response selected" : "responses selected"}
      />

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Response details"
        description={
          selected
            ? `Submitted ${formatDateTime(selected.submittedAt, { timeZone, dateFormat })}${
                selected.respondentEmail ? ` · ${selected.respondentEmail}` : " · Anonymous"
              }`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Button
              variant="danger"
              onClick={() => {
                setDeleteIds(selected ? [selected.id] : null);
                setSelected(null);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete response
            </Button>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </>
        }
      >
        <div className="divide-y divide-line">
          {selected?.answers.map((answer) => (
            <div key={answer.id} className="py-3 first:pt-0 last:pb-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                {answer.questionSnapshot.title}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[13px] font-medium text-ink">
                {displayAnswer(answer.answerValue)}
              </p>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteIds}
        onClose={() => setDeleteIds(null)}
        onConfirm={remove}
        title={`Delete ${deleteIds?.length ?? 0} response${deleteIds?.length === 1 ? "" : "s"}?`}
        description="The selected responses and all of their answers will be removed. This cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        loading={busy}
      />
    </div>
  );
}
