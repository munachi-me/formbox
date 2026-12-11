"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Form, FormStatus } from "@/db/schema";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Pagination,
  RowMenu,
  SearchInput,
  Segmented,
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
  Tr,
} from "./ui";
import { NewFormButton } from "./NewFormButton";
import { useToast } from "./Toast";
import {
  Archive,
  ArrowUpRight,
  ChartNoAxesCombined,
  Copy,
  Eye,
  Files,
  Globe2,
  LayoutGrid,
  Link2,
  List,
  MessageSquare,
  PenLine,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

type Item = Form & { responseCount: number };
type Action = "publish" | "unpublish" | "archive" | "restore" | "delete" | "duplicate";
type Filter = "all" | "draft" | "published" | "closed" | "archived";

const PAGE_SIZE = 15;

function formStatus(form: Item) {
  if (form.status === "published" && form.settings.closed) return "closed";
  return form.status;
}

export function FormsManager({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState("updated");
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState<{ ids: string[]; action: Action } | null>(null);
  const [busy, setBusy] = useState(false);

  const counts = useMemo(
    () => ({
      all: items.length,
      draft: items.filter((f) => formStatus(f) === "draft").length,
      published: items.filter((f) => formStatus(f) === "published").length,
      closed: items.filter((f) => formStatus(f) === "closed").length,
      archived: items.filter((f) => formStatus(f) === "archived").length,
    }),
    [items]
  );

  const list = useMemo(() => {
    return items
      .filter((f) => filter === "all" || formStatus(f) === filter)
      .filter((f) =>
        `${f.title} ${f.description}`.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        if (sort === "name") return a.title.localeCompare(b.title);
        if (sort === "oldest") return +new Date(a.createdAt) - +new Date(b.createdAt);
        if (sort === "responses") return b.responseCount - a.responseCount;
        return +new Date(b.updatedAt) - +new Date(a.updatedAt);
      });
  }, [items, filter, search, sort]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const visible = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const allVisibleSelected = visible.length > 0 && visible.every((f) => selected.includes(f.id));

  async function act(ids: string[], action: Action) {
    setBusy(true);
    let successes = 0;
    const failed: string[] = [];

    for (const id of ids) {
      const form = items.find((f) => f.id === id);
      if (!form) continue;
      try {
        const path = `/api/forms/${id}${action === "duplicate" ? "/duplicate" : ""}`;
        const method = action === "delete" ? "DELETE" : action === "duplicate" ? "POST" : "PATCH";
        const status: FormStatus =
          action === "publish" ? "published" : action === "archive" ? "archived" : "draft";
        const r = await fetch(path, {
          method,
          headers: { "Content-Type": "application/json" },
          ...(method === "PATCH" ? { body: JSON.stringify({ status }) } : {}),
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        successes++;
        if (action === "delete") setItems((v) => v.filter((x) => x.id !== id));
        else if (action === "duplicate")
          setItems((v) => [{ ...data.form, responseCount: 0 }, ...v]);
        else setItems((v) => v.map((x) => (x.id === id ? { ...x, ...data.form } : x)));
      } catch (e) {
        failed.push(`${form.title}: ${e instanceof Error ? e.message : "Action failed"}`);
      }
    }

    setSelected([]);
    setConfirm(null);
    setBusy(false);
    if (successes) {
      const verb =
        action === "publish"
          ? "published"
          : action === "delete"
            ? "deleted"
            : action === "duplicate"
              ? "duplicated"
              : action === "restore"
                ? "restored"
                : action === "archive"
                  ? "archived"
                  : "unpublished";
      toast(`${successes} form${successes === 1 ? "" : "s"} ${verb}`);
    }
    if (failed.length) toast(failed.slice(0, 2).join("; "), "error");
    router.refresh();
  }

  const copy = async (form: Item) => {
    await navigator.clipboard.writeText(`${location.origin}/f/${form.slug}`);
    toast("Public link copied");
  };

  const toggle = (id: string) =>
    setSelected((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));

  const toggleVisible = (checked: boolean) => {
    if (checked) setSelected((v) => [...new Set([...v, ...visible.map((f) => f.id)])]);
    else setSelected((v) => v.filter((id) => !visible.some((f) => f.id === id)));
  };

  const menuItems = (form: Item) => [
    {
      label: "Open builder",
      icon: <PenLine className="h-3.5 w-3.5" />,
      onSelect: () => router.push(`/dashboard/forms/${form.id}/builder`),
    },
    {
      label: "Preview",
      icon: <Eye className="h-3.5 w-3.5" />,
      onSelect: () => router.push(`/dashboard/forms/${form.id}/preview`),
    },
    {
      label: "Responses",
      icon: <MessageSquare className="h-3.5 w-3.5" />,
      onSelect: () => router.push(`/dashboard/forms/${form.id}/responses`),
    },
    {
      label: "Analytics",
      icon: <ChartNoAxesCombined className="h-3.5 w-3.5" />,
      onSelect: () => router.push(`/dashboard/forms/${form.id}/analytics`),
    },
    {
      label: "Duplicate",
      icon: <Copy className="h-3.5 w-3.5" />,
      onSelect: () => act([form.id], "duplicate"),
    },
    ...(form.status === "published"
      ? [
          { label: "Copy link", icon: <Link2 className="h-3.5 w-3.5" />, onSelect: () => copy(form) },
          {
            label: "Unpublish",
            icon: <Globe2 className="h-3.5 w-3.5" />,
            onSelect: () => act([form.id], "unpublish"),
          },
        ]
      : form.status === "archived"
        ? [
            {
              label: "Restore to draft",
              icon: <RotateCcw className="h-3.5 w-3.5" />,
              onSelect: () => act([form.id], "restore"),
            },
          ]
        : [
            {
              label: "Publish",
              icon: <Globe2 className="h-3.5 w-3.5" />,
              onSelect: () => act([form.id], "publish"),
            },
          ]),
    ...(form.status !== "archived"
      ? [
          {
            label: "Archive",
            icon: <Archive className="h-3.5 w-3.5" />,
            onSelect: () => act([form.id], "archive"),
            separator: true,
          },
        ]
      : []),
    {
      label: "Delete",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      onSelect: () => setConfirm({ ids: [form.id], action: "delete" }),
      destructive: true,
      separator: form.status === "archived",
    },
  ];

  const grid = (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map((form) => (
        <article
          key={form.id}
          className="group flex flex-col rounded-xl border border-line bg-surface p-4 shadow-xs transition-colors hover:border-line-strong"
        >
          <div className="flex items-start justify-between gap-2">
            <StatusBadge status={formStatus(form)} />
            <div className="flex items-center gap-1">
              <Checkbox
                aria-label={`Select ${form.title}`}
                checked={selected.includes(form.id)}
                onChange={() => toggle(form.id)}
              />
              <RowMenu label={`Actions for ${form.title}`} items={menuItems(form)} />
            </div>
          </div>
          <Link
            href={`/dashboard/forms/${form.id}/builder`}
            className="mt-3 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink hover:text-brand-strong dark:hover:text-brand"
          >
            {form.title}
          </Link>
          <p className="mt-1 line-clamp-2 flex-1 text-[11.5px] leading-5 text-muted">
            {form.description || "No description yet."}
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[10.5px] text-faint">
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3 w-3" /> {form.responseCount} responses
            </span>
            <span>{formatDate(form.updatedAt)}</span>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Forms"
        title="Forms"
        description="Create, publish, and keep track of everything you collect."
        actions={<NewFormButton />}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All", count: counts.all },
            { value: "draft", label: "Drafts", count: counts.draft },
            { value: "published", label: "Published", count: counts.published },
            { value: "closed", label: "Closed", count: counts.closed },
            { value: "archived", label: "Archived", count: counts.archived },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search forms…"
            className="w-full sm:w-56"
          />
          <div className="w-[150px] shrink-0">
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full"
              aria-label="Sort forms"
            >
              <option value="updated">Last updated</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A–Z</option>
              <option value="responses">Most responses</option>
            </Select>
          </div>
          <div className="hidden rounded-lg border border-line bg-surface p-0.5 sm:flex">
            <button
              onClick={() => setView("list")}
              aria-label="List view"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                view === "list" ? "bg-subtle text-ink" : "text-faint hover:text-ink"
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                view === "grid" ? "bg-subtle text-ink" : "text-faint hover:text-ink"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand/25 bg-brand-soft px-3 py-2">
          <span className="text-[11.5px] font-semibold text-brand-strong">
            {selected.length} selected
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => act(selected, "publish")}>
              Publish
            </Button>
            <Button size="sm" variant="secondary" onClick={() => act(selected, "archive")}>
              Archive
            </Button>
            <Button size="sm" variant="secondary" onClick={() => act(selected, "restore")}>
              Restore
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirm({ ids: selected, action: "delete" })}
            >
              Delete
            </Button>
            <button
              onClick={() => setSelected([])}
              className="px-2 text-[11px] text-brand-strong hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <EmptyState
          icon={items.length ? <Search className="h-5 w-5" /> : <Files className="h-5 w-5" />}
          title={items.length ? "No forms match" : "Make your first form"}
          description={
            items.length
              ? "Try a different search or status filter."
              : "Create a form from scratch or start with a template."
          }
          action={
            items.length ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <NewFormButton />
            )
          }
        />
      ) : view === "grid" ? (
        grid
      ) : (
        <>
          <div className="sm:hidden">{grid}</div>
          <div className="hidden sm:block">
            <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              <Table minWidth="min-w-[760px]">
            <thead>
              <tr>
                <Th className="w-10">
                  <Checkbox
                    aria-label="Select page"
                    checked={allVisibleSelected}
                    onChange={(e) => toggleVisible(e.target.checked)}
                  />
                </Th>
                <Th>Form</Th>
                <Th>Status</Th>
                <Th align="right">Responses</Th>
                <Th>Created</Th>
                <Th>Updated</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {visible.map((form) => (
                <Tr key={form.id}>
                  <Td>
                    <Checkbox
                      aria-label={`Select ${form.title}`}
                      checked={selected.includes(form.id)}
                      onChange={() => toggle(form.id)}
                    />
                  </Td>
                  <Td>
                    <Link
                      href={`/dashboard/forms/${form.id}/builder`}
                      className="group flex max-w-[340px] items-center gap-1.5"
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 truncate text-[12.5px] font-medium text-ink group-hover:text-brand-strong dark:group-hover:text-brand">
                          {form.title}
                          <ArrowUpRight className="h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                        </span>
                        {form.description && (
                          <span className="mt-0.5 block truncate text-[10.5px] text-faint">
                            {form.description}
                          </span>
                        )}
                      </span>
                    </Link>
                  </Td>
                  <Td>
                    <StatusBadge status={formStatus(form)} />
                  </Td>
                  <Td align="right">
                    <span className="inline-flex items-center gap-1 tabular-nums text-muted">
                      <MessageSquare className="h-3 w-3 text-faint" />
                      {form.responseCount}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted">
                    {formatDate(form.createdAt)}
                  </Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted">
                    {formatDate(form.updatedAt)}
                  </Td>
                  <Td>
                    <RowMenu label={`Actions for ${form.title}`} items={menuItems(form)} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
              <div className="border-t border-line px-3 py-2.5">
                <Pagination
                  page={safePage}
                  pages={pages}
                  total={list.length}
                  pageSize={PAGE_SIZE}
                  onPage={setPage}
                />
              </div>
            </div>
          </div>
          <div className="sm:hidden">
            <Pagination
              page={safePage}
              pages={pages}
              total={list.length}
              pageSize={PAGE_SIZE}
              onPage={setPage}
            />
          </div>
        </>
      )}

      {view === "grid" && list.length > 0 && (
        <Pagination
          page={safePage}
          pages={pages}
          total={list.length}
          pageSize={PAGE_SIZE}
          onPage={setPage}
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && act(confirm.ids, confirm.action)}
        title={`Delete ${confirm?.ids.length === 1 ? "this form" : `${confirm?.ids.length ?? 0} forms`}?`}
        description="The forms and all of their responses will be permanently deleted. This cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        loading={busy}
      />
    </div>
  );
}
