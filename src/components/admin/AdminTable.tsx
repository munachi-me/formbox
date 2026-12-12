"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Button,
  Modal,
  Pagination,
  RowMenu,
  SearchInput,
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { SelectionActionPane, type SelectionAction } from "@/components/SelectionActionPane";
import { useToast } from "@/components/Toast";
import {
  Archive,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Globe2,
  Inbox,
  Pause,
  Play,
  RotateCcw,
  Search,
  Trash2,
  UserCog,
} from "lucide-react";

export type TableRow = {
  id: string;
  cells: string[];
  href?: string;
  status?: string;
  searchText?: string;
};

export type TableAction = {
  label: string;
  method: "PATCH" | "POST" | "DELETE";
  path: string;
  body?: object;
  destructive?: boolean;
};

const PAGE_SIZE = 20;

function actionIcon(action: TableAction) {
  const label = action.label.toLowerCase();
  if (label.includes("view")) return <Eye className="h-3.5 w-3.5" />;
  if (label.includes("duplicate")) return <Copy className="h-3.5 w-3.5" />;
  if (label.includes("unpublish")) return <EyeOff className="h-3.5 w-3.5" />;
  if (label.includes("publish")) return <Globe2 className="h-3.5 w-3.5" />;
  if (label.includes("restore")) return <RotateCcw className="h-3.5 w-3.5" />;
  if (label.includes("archive")) return <Archive className="h-3.5 w-3.5" />;
  if (label.includes("suspend")) return <Pause className="h-3.5 w-3.5" />;
  if (label.includes("reactivate")) return <Play className="h-3.5 w-3.5" />;
  if (label.includes("delete")) return <Trash2 className="h-3.5 w-3.5" />;
  if (label.includes("export")) return <Download className="h-3.5 w-3.5" />;
  return <UserCog className="h-3.5 w-3.5" />;
}

export function AdminTable({
  columns,
  rows,
  actions = () => [],
  exportUrl,
  filters,
  bulkActions,
  actionKind,
  selectable = true,
}: {
  columns: string[];
  rows: TableRow[];
  actions?: (row: TableRow) => TableAction[];
  exportUrl?: string;
  filters?: { label: string; values: string[] };
  bulkActions?: TableAction[];
  actionKind?: "creators" | "forms" | "responses";
  selectable?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ row: TableRow; action: TableAction } | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState<{ action: TableAction; ids: string[] } | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [planId, setPlanId] = useState("free");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const filtered = useMemo(() => {
    const result = rows.filter(
      (row) =>
        (filter === "all" || row.status === filter) &&
        `${row.cells.join(" ")} ${row.searchText ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase())
    );
    return sort === "oldest" ? [...result].reverse() : result;
  }, [rows, filter, query, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const allSelected = visible.length > 0 && visible.every((r) => selected.includes(r.id));
  const selectedRows = rows.filter((row) => selected.includes(row.id));

  function rowActions(row: TableRow): TableAction[] {
    if (actionKind === "creators") {
      const suspended = row.status === "suspended";
      return [
        {
          label: suspended ? "Reactivate" : "Suspend",
          method: "PATCH",
          path: `/api/admin/creators/${row.id}`,
          body: { suspended: !suspended },
          destructive: !suspended,
        },
        {
          label: "Delete creator",
          method: "DELETE",
          path: `/api/admin/creators/${row.id}`,
          destructive: true,
        },
      ];
    }
    if (actionKind === "forms") {
      const archived = row.status === "archived";
      const published = row.status === "published";
      return [
        {
          label: "Duplicate",
          method: "POST",
          path: `/api/admin/forms/${row.id}`,
        },
        {
          label: published ? "Unpublish" : archived ? "Restore" : "Publish",
          method: "PATCH",
          path: `/api/admin/forms/${row.id}`,
          body: { status: published ? "draft" : archived ? "draft" : "published" },
        },
        ...(archived
          ? []
          : [
              {
                label: "Archive",
                method: "PATCH" as const,
                path: `/api/admin/forms/${row.id}`,
                body: { status: "archived" },
              },
            ]),
        {
          label: "Delete form",
          method: "DELETE",
          path: `/api/admin/forms/${row.id}`,
          destructive: true,
        },
      ];
    }
    if (actionKind === "responses") {
      return [
        {
          label: "Delete response",
          method: "DELETE",
          path: `/api/admin/responses/${row.id}`,
          destructive: true,
        },
      ];
    }
    return actions(row);
  }

  function bulkActionsFor(items: TableRow[]): TableAction[] {
    if (bulkActions?.length) return bulkActions;
    if (actionKind === "creators") {
      const anyActive = items.some((row) => row.status !== "suspended");
      const anySuspended = items.some((row) => row.status === "suspended");
      return [
        ...(anyActive
          ? [
              {
                label: "Suspend",
                method: "PATCH" as const,
                path: "/api/admin/creators/:id",
                body: { suspended: true },
                destructive: true,
              },
            ]
          : []),
        ...(anySuspended
          ? [
              {
                label: "Reactivate",
                method: "PATCH" as const,
                path: "/api/admin/creators/:id",
                body: { suspended: false },
              },
            ]
          : []),
        {
          label: "Delete creators",
          method: "DELETE" as const,
          path: "/api/admin/creators/:id",
          destructive: true,
        },
      ];
    }
    if (actionKind === "forms") {
      const allDraft = items.every((row) => row.status === "draft");
      const allPublished = items.every((row) => row.status === "published");
      const allArchived = items.every((row) => row.status === "archived");
      const anyActive = items.some((row) => row.status !== "archived");
      return [
        ...(allDraft
          ? [
              {
                label: "Publish",
                method: "PATCH" as const,
                path: "/api/admin/forms/:id",
                body: { status: "published" },
              },
            ]
          : []),
        ...(allPublished
          ? [
              {
                label: "Unpublish",
                method: "PATCH" as const,
                path: "/api/admin/forms/:id",
                body: { status: "draft" },
              },
            ]
          : []),
        ...(allArchived
          ? [
              {
                label: "Restore",
                method: "PATCH" as const,
                path: "/api/admin/forms/:id",
                body: { status: "draft" },
              },
            ]
          : []),
        ...(anyActive
          ? [
              {
                label: "Archive",
                method: "PATCH" as const,
                path: "/api/admin/forms/:id",
                body: { status: "archived" },
              },
            ]
          : []),
        {
          label: "Duplicate",
          method: "POST" as const,
          path: "/api/admin/forms/:id",
        },
        {
          label: "Delete forms",
          method: "DELETE" as const,
          path: "/api/admin/forms/:id",
          destructive: true,
        },
      ];
    }
    if (actionKind === "responses") {
      return [
        {
          label: "Delete responses",
          method: "DELETE",
          path: "/api/admin/responses/:id",
          destructive: true,
        },
      ];
    }
    return bulkActions ?? [];
  }

  async function perform(row: TableRow, action: TableAction) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(action.path, {
        method: action.method,
        headers: { "Content-Type": "application/json" },
        ...(action.body ? { body: JSON.stringify(action.body) } : {}),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Action failed");
      toast(`${action.label} completed`);
      setConfirm(null);
      setSelected((value) => value.filter((id) => id !== row.id));
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function performBulk(action: TableAction, ids: string[] = selected) {
    if (!ids.length || busy) return;
    setBusy(true);
    let done = 0;
    const failed: { id: string; label: string; message: string }[] = [];
    for (const id of ids) {
      const row = rows.find((item) => item.id === id);
      try {
        const r = await fetch(action.path.replace(":id", id), {
          method: action.method,
          headers: { "Content-Type": "application/json" },
          ...(action.body ? { body: JSON.stringify(action.body) } : {}),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error ?? "Action failed");
        done++;
      } catch (e) {
        failed.push({
          id,
          label: row?.cells[0] ?? id.slice(0, 8),
          message: e instanceof Error ? e.message : "Action failed",
        });
      }
    }
    setBusy(false);
    setBulkConfirm(null);
    setSelected(failed.map((item) => item.id));
    if (done) {
      toast(`${done} record${done === 1 ? "" : "s"} updated`);
      router.refresh();
    }
    if (failed.length) {
      const names = failed.slice(0, 2).map((item) => `${item.label} (${item.message})`).join("; ");
      toast(
        `${failed.length} record${failed.length === 1 ? "" : "s"} failed${done ? `, ${done} updated` : ""}: ${names}${failed.length > 2 ? ` +${failed.length - 2} more` : ""}`,
        "error"
      );
    }
  }

  async function exportSelected(ids: string[] = selected) {
    if (!exportUrl || !ids.length || busy) return;
    setBusy(true);
    try {
      const url = new URL(exportUrl, window.location.origin);
      url.searchParams.set("ids", ids.join(","));
      const r = await fetch(url);
      if (!r.ok) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not export records");
      }
      const blob = await r.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "formbox-selected-export.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      toast(`${ids.length} record${ids.length === 1 ? "" : "s"} exported`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not export records", "error");
    } finally {
      setBusy(false);
    }
  }

  async function assignPlan() {
    if (busy || !selected.length) return;
    await performBulk({
      label: `Change plan to ${planId}`,
      method: "PATCH",
      path: "/api/admin/creators/:id",
      body: { planId },
    });
    setPlanOpen(false);
  }

  function runBulk(action: TableAction) {
    if (action.destructive) setBulkConfirm({ action, ids: selected });
    else void performBulk(action);
  }

  const toggle = (id: string) =>
    setSelected((value) => (value.includes(id) ? value.filter((x) => x !== id) : [...value, id]));

  const paneActions: SelectionAction[] = [];
  if (selectedRows.length === 1) {
    const row = selectedRows[0];
    if (row.href) {
      paneActions.push({
        key: "view",
        label: "View details",
        icon: <Eye className="h-3.5 w-3.5" />,
        onSelect: () => router.push(row.href!),
      });
    }
    if (actionKind === "responses" && exportUrl) {
      paneActions.push({
        key: "export",
        label: "Export response",
        icon: <Download className="h-3.5 w-3.5" />,
        onSelect: () => exportSelected([row.id]),
      });
    }
    const singleActions = rowActions(row);
    for (const action of singleActions.filter((item) => !item.destructive)) {
      paneActions.push({
        key: action.label,
        label: action.label,
        icon: actionIcon(action),
        onSelect: () => void perform(row, action),
      });
    }
    if (actionKind === "creators") {
      paneActions.push({
        key: "plan",
        label: "Change plan",
        icon: <CreditCard className="h-3.5 w-3.5" />,
        onSelect: () => setPlanOpen(true),
      });
    }
    for (const action of singleActions.filter((item) => item.destructive)) {
      paneActions.push({
        key: action.label,
        label: action.label,
        icon: actionIcon(action),
        destructive: true,
        onSelect: () => setConfirm({ row, action }),
      });
    }
  } else if (selectedRows.length > 1) {
    if (actionKind === "responses" && exportUrl) {
      paneActions.push({
        key: "export",
        label: "Export selected",
        icon: <Download className="h-3.5 w-3.5" />,
        onSelect: () => exportSelected(selected),
      });
    }
    for (const action of bulkActionsFor(selectedRows)) {
      paneActions.push({
        key: action.label,
        label: action.label,
        icon: actionIcon(action),
        destructive: action.destructive,
        onSelect: () => runBulk(action),
      });
    }
    if (actionKind === "creators") {
      paneActions.push({
        key: "plan",
        label: "Change plan",
        icon: <CreditCard className="h-3.5 w-3.5" />,
        onSelect: () => setPlanOpen(true),
      });
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Search records…"
          className="w-full sm:max-w-xs"
        />
        {filters && (
          <div className="w-full shrink-0 sm:w-[170px]">
            <Select
              className="w-full"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              aria-label={`Filter by ${filters.label}`}
            >
              <option value="all">All {filters.label}</option>
              {filters.values.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Select>
          </div>
        )}
        <div className="w-full shrink-0 sm:w-[150px]">
          <Select
            className="w-full"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort records"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>
        {exportUrl && (
          <a
            href={exportUrl}
            className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-3 text-[12px] font-medium text-ink shadow-xs hover:bg-subtle sm:ml-auto"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {visible.length ? (
          <Table minWidth="min-w-[720px]">
            <thead>
              <tr>
                {selectable && (
                  <Th className="w-10">
                    <Checkbox
                      aria-label="Select page"
                      checked={allSelected}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...new Set([...selected, ...visible.map((r) => r.id)])]
                            : selected.filter((id) => !visible.some((r) => r.id === id))
                        )
                      }
                    />
                  </Th>
                )}
                {columns.map((column) => (
                  <Th key={column}>{column}</Th>
                ))}
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <Tr key={row.id}>
                  {selectable && (
                    <Td>
                      <Checkbox
                        aria-label={`Select ${row.cells[0]}`}
                        checked={selected.includes(row.id)}
                        onChange={() => toggle(row.id)}
                      />
                    </Td>
                  )}
                  {row.cells.map((cell, i) => (
                    <Td
                      key={i}
                      className={i === 0 ? "max-w-[260px]" : "whitespace-nowrap"}
                    >
                      {i === 0 && row.href ? (
                        <Link href={row.href} className="block truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand">
                          {cell}
                        </Link>
                      ) : cell === row.status ? (
                        <StatusBadge status={cell} />
                      ) : (
                        <span className={i === 0 ? "truncate font-medium text-ink" : "text-muted"}>{cell}</span>
                      )}
                    </Td>
                  ))}
                  <Td>
                    <RowMenu
                      label={`Actions for ${row.cells[0]}`}
                      items={[
                        ...(row.href
                          ? [
                              {
                                label: "View details",
                                icon: <Eye className="h-3.5 w-3.5" />,
                                onSelect: () => router.push(row.href!),
                              },
                            ]
                          : []),
                        ...rowActions(row).map((action) => ({
                          label: action.label,
                          icon: actionIcon(action),
                          onSelect: () =>
                            action.destructive ? setConfirm({ row, action }) : void perform(row, action),
                          destructive: action.destructive,
                          separator: action.destructive,
                        })),
                      ]}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={rows.length ? <Search className="h-5 w-5" /> : <Inbox className="h-5 w-5" />}
              title={rows.length ? "No matching records" : "Nothing here yet"}
              description={
                rows.length
                  ? "Try a different search, filter, or sort."
                  : "Records will appear here as they are created."
              }
              action={
                rows.length ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setFilter("all");
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
        {visible.length > 0 && (
          <div className="border-t border-line px-3 py-2.5">
            <Pagination
              page={safePage}
              pages={pages}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onPage={setPage}
            />
          </div>
        )}
      </div>

      {selectable && (
        <SelectionActionPane
          count={selected.length}
          actions={paneActions}
          onClear={() => setSelected([])}
          busy={busy}
          label={selected.length === 1 ? "record selected" : "records selected"}
        />
      )}

      <ConfirmDialog
        open={!!bulkConfirm}
        onClose={() => setBulkConfirm(null)}
        onConfirm={() => bulkConfirm && performBulk(bulkConfirm.action, bulkConfirm.ids)}
        title={`${bulkConfirm?.action.label ?? "Update"} ${bulkConfirm?.ids.length ?? 0} records?`}
        description={`This will affect ${bulkConfirm?.ids.length ?? 0} selected record${bulkConfirm?.ids.length === 1 ? "" : "s"}. This action may not be reversible.`}
        confirmLabel="Confirm"
        destructive={bulkConfirm?.action.destructive}
        loading={busy}
      />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && perform(confirm.row, confirm.action)}
        title={`Confirm ${confirm?.action.label.toLowerCase() ?? "action"}?`}
        description={`This action affects ${confirm?.row.cells[0]}. It may not be reversible.`}
        confirmLabel="Confirm"
        destructive
        loading={busy}
      />

      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Change plan"
        description={`Assign a plan to ${selected.length} selected creator${selected.length === 1 ? "" : "s"}.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button loading={busy} disabled={!selected.length} onClick={assignPlan}>
              Assign plan
            </Button>
          </>
        }
      >
        <label htmlFor="bulk-plan" className="mb-1.5 block text-[11.5px] font-medium text-ink">
          Plan
        </label>
        <Select id="bulk-plan" value={planId} onChange={(e) => setPlanId(e.target.value)}>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="business">Business</option>
        </Select>
        <p className="mt-2 text-[11px] leading-5 text-muted">
          Entitlements and limits update immediately. The server validates the plan assignment.
        </p>
      </Modal>
    </div>
  );
}
