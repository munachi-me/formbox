"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Button,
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
import { useToast } from "@/components/Toast";
import { Download, Eye, Inbox, Search } from "lucide-react";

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

export function AdminTable({
  columns,
  rows,
  actions = () => [],
  exportUrl,
  filters,
  bulkAction,
  actionKind,
}: {
  columns: string[];
  rows: TableRow[];
  actions?: (row: TableRow) => TableAction[];
  exportUrl?: string;
  filters?: { label: string; values: string[] };
  bulkAction?: TableAction;
  actionKind?: "members" | "forms" | "responses";
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ row: TableRow; action: TableAction } | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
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

  async function perform(row: TableRow, action: TableAction) {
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
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function performBulk() {
    if (!bulkAction) return;
    setBusy(true);
    let done = 0;
    for (const id of selected) {
      try {
        const r = await fetch(bulkAction.path.replace(":id", id), {
          method: bulkAction.method,
          headers: { "Content-Type": "application/json" },
          ...(bulkAction.body ? { body: JSON.stringify(bulkAction.body) } : {}),
        });
        if (r.ok) done++;
      } catch {
        /* continue with the rest */
      }
    }
    setBusy(false);
    setBulkConfirm(false);
    setSelected([]);
    toast(
      `${done} of ${selected.length} records updated`,
      done === selected.length ? "success" : "error"
    );
    router.refresh();
  }

  const rowActions = (row: TableRow): TableAction[] => {
    if (actionKind === "members")
      return [
        {
          label: row.status === "suspended" ? "Reactivate" : "Suspend",
          method: "PATCH",
          path: `/api/admin/members/${row.id}`,
          body: { suspended: row.status !== "suspended" },
          destructive: row.status !== "suspended",
        },
        { label: "Delete member", method: "DELETE", path: `/api/admin/members/${row.id}`, destructive: true },
      ];
    if (actionKind === "forms")
      return [
        { label: "Duplicate", method: "POST", path: `/api/admin/forms/${row.id}` },
        {
          label:
            row.status === "published"
              ? "Unpublish"
              : row.status === "archived"
                ? "Restore"
                : "Publish",
          method: "PATCH",
          path: `/api/admin/forms/${row.id}`,
          body: { status: row.status === "published" || row.status === "archived" ? "draft" : "published" },
        },
        { label: "Archive", method: "PATCH", path: `/api/admin/forms/${row.id}`, body: { status: "archived" } },
        { label: "Delete form", method: "DELETE", path: `/api/admin/forms/${row.id}`, destructive: true },
      ];
    if (actionKind === "responses")
      return [{ label: "Delete response", method: "DELETE", path: `/api/admin/responses/${row.id}`, destructive: true }];
    return actions(row);
  };

  const toggle = (id: string) =>
    setSelected((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));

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
          <Select
            className="w-auto"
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
        )}
        <Select
          className="w-auto"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort records"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </Select>
        {exportUrl && (
          <a
            href={exportUrl}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[12px] font-medium text-ink shadow-xs hover:bg-subtle sm:ml-auto"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        )}
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand/25 bg-brand-soft px-3 py-2">
          <span className="text-[11.5px] font-semibold text-brand-strong">
            {selected.length} selected
          </span>
          {bulkAction && (
            <Button
              size="sm"
              variant={bulkAction.destructive ? "danger" : "secondary"}
              onClick={() => setBulkConfirm(true)}
            >
              {bulkAction.label} selected
            </Button>
          )}
          <button onClick={() => setSelected([])} className="ml-auto text-[11px] text-brand-strong hover:underline">
            Clear
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {visible.length ? (
          <Table minWidth="min-w-[720px]">
            <thead>
              <tr>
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
                {columns.map((column) => (
                  <Th key={column}>{column}</Th>
                ))}
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <Tr key={row.id}>
                  <Td>
                    <Checkbox
                      aria-label={`Select ${row.cells[0]}`}
                      checked={selected.includes(row.id)}
                      onChange={() => toggle(row.id)}
                    />
                  </Td>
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

      <ConfirmDialog
        open={bulkConfirm}
        onClose={() => setBulkConfirm(false)}
        onConfirm={performBulk}
        title={`${bulkAction?.label ?? "Update"} ${selected.length} records?`}
        description={`This will affect ${selected.length} selected record${selected.length === 1 ? "" : "s"}. Some changes may not be reversible.`}
        confirmLabel="Confirm"
        destructive={bulkAction?.destructive}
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
    </div>
  );
}
