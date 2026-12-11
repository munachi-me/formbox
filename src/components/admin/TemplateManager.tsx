"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { managedTemplates } from "@/db/schema";
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  RowMenu,
  Select,
  StatusBadge,
  Table,
  Td,
  Textarea,
  Th,
  Tr,
} from "@/components/ui";
import { SelectionActionPane, type SelectionAction } from "@/components/SelectionActionPane";
import { useToast } from "@/components/Toast";
import { formatDate } from "@/lib/utils";
import {
  Archive,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  LayoutTemplate,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

type Template = typeof managedTemplates.$inferSelect;

const EXAMPLE = JSON.stringify(
  [
    { type: "short_text", title: "Full name", description: "", required: true, options: [], settings: {} },
    { type: "email", title: "Email address", description: "", required: true, options: [], settings: {} },
  ],
  null,
  2
);

export function TemplateManager({ initial }: { initial: Template[] }) {
  const [edit, setEdit] = useState<Template | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [status, setStatus] = useState("draft");
  const [questions, setQuestions] = useState(EXAMPLE);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<Template[] | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  function open(template: Template | "new") {
    setEdit(template);
    setTitle(template === "new" ? "" : template.title);
    setDescription(template === "new" ? "" : template.description);
    setCategory(template === "new" ? "General" : template.category);
    setStatus(template === "new" ? "draft" : template.status);
    setQuestions(template === "new" ? EXAMPLE : JSON.stringify(template.questions, null, 2));
    setError("");
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const parsed = JSON.parse(questions);
      const path = edit === "new" ? "/api/admin/templates" : `/api/admin/templates/${edit?.id}`;
      const r = await fetch(path, {
        method: edit === "new" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, category, status, questions: parsed }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      toast("Template saved");
      setEdit(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid template");
    } finally {
      setBusy(false);
    }
  }

  type TemplateAction = "publish" | "unpublish" | "archive" | "restore" | "duplicate" | "delete";

  async function actMany(ids: string[], action: TemplateAction) {
    if (busy || !ids.length) return;
    setBusy(true);
    let done = 0;
    const failed: { id: string; label: string; message: string }[] = [];
    for (const id of ids) {
      const template = initial.find((item) => item.id === id);
      const method =
        action === "duplicate" ? "POST" : action === "delete" ? "DELETE" : "PATCH";
      const body =
        method === "PATCH"
          ? {
              status:
                action === "publish"
                  ? "published"
                  : action === "archive"
                    ? "archived"
                    : "draft",
            }
          : undefined;
      try {
        const r = await fetch(`/api/admin/templates/${id}`, {
          method,
          headers: { "Content-Type": "application/json" },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error ?? "Action failed");
        done++;
      } catch (e) {
        failed.push({
          id,
          label: template?.title ?? id.slice(0, 8),
          message: e instanceof Error ? e.message : "Action failed",
        });
      }
    }
    setBusy(false);
    setConfirm(null);
    setSelected(failed.map((item) => item.id));
    if (done) {
      const verb =
        action === "publish"
          ? "published"
          : action === "unpublish"
            ? "unpublished"
            : action === "archive"
              ? "archived"
              : action === "restore"
                ? "restored"
                : action === "duplicate"
                  ? "duplicated"
                  : "deleted";
      toast(`${done} template${done === 1 ? "" : "s"} ${verb}`);
      router.refresh();
    }
    if (failed.length) {
      const names = failed.slice(0, 2).map((item) => `${item.label} (${item.message})`).join("; ");
      toast(
        `${failed.length} template${failed.length === 1 ? "" : "s"} failed${done ? `, ${done} succeeded` : ""}: ${names}${failed.length > 2 ? ` +${failed.length - 2} more` : ""}`,
        "error"
      );
    }
  }

  const selectedTemplates = initial.filter((template) => selected.includes(template.id));
  const allSelected = initial.length > 0 && initial.every((template) => selected.includes(template.id));
  const toggle = (id: string) =>
    setSelected((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]));
  const paneActions: SelectionAction[] = [];

  if (selectedTemplates.length === 1) {
    const template = selectedTemplates[0];
    paneActions.push(
      {
        key: "edit",
        label: "Edit / preview",
        icon: <Eye className="h-3.5 w-3.5" />,
        onSelect: () => open(template),
      },
      {
        key: "duplicate",
        label: "Duplicate",
        icon: <Copy className="h-3.5 w-3.5" />,
        onSelect: () => actMany([template.id], "duplicate"),
      }
    );
    if (template.status === "published") {
      paneActions.push({
        key: "unpublish",
        label: "Unpublish",
        icon: <EyeOff className="h-3.5 w-3.5" />,
        onSelect: () => actMany([template.id], "unpublish"),
      });
    } else if (template.status === "archived") {
      paneActions.push({
        key: "restore",
        label: "Restore",
        icon: <RotateCcw className="h-3.5 w-3.5" />,
        onSelect: () => actMany([template.id], "restore"),
      });
    } else {
      paneActions.push({
        key: "publish",
        label: "Publish",
        icon: <Globe2 className="h-3.5 w-3.5" />,
        onSelect: () => actMany([template.id], "publish"),
      });
    }
    if (template.status !== "archived") {
      paneActions.push({
        key: "archive",
        label: "Archive",
        icon: <Archive className="h-3.5 w-3.5" />,
        onSelect: () => actMany([template.id], "archive"),
      });
    }
    paneActions.push({
      key: "delete",
      label: "Delete",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      destructive: true,
      onSelect: () => setConfirm([template]),
    });
  } else if (selectedTemplates.length > 1) {
    paneActions.push({
      key: "duplicate",
      label: "Duplicate",
      icon: <Copy className="h-3.5 w-3.5" />,
      onSelect: () => actMany(selected, "duplicate"),
    });
    if (selectedTemplates.some((template) => template.status !== "published")) {
      paneActions.push({
        key: "publish",
        label: "Publish",
        icon: <Globe2 className="h-3.5 w-3.5" />,
        onSelect: () => actMany(selected, "publish"),
      });
    }
    if (selectedTemplates.some((template) => template.status === "published")) {
      paneActions.push({
        key: "unpublish",
        label: "Unpublish",
        icon: <EyeOff className="h-3.5 w-3.5" />,
        onSelect: () => actMany(selected, "unpublish"),
      });
    }
    if (selectedTemplates.some((template) => template.status !== "archived")) {
      paneActions.push({
        key: "archive",
        label: "Archive",
        icon: <Archive className="h-3.5 w-3.5" />,
        onSelect: () => actMany(selected, "archive"),
      });
    }
    if (selectedTemplates.some((template) => template.status === "archived")) {
      paneActions.push({
        key: "restore",
        label: "Restore",
        icon: <RotateCcw className="h-3.5 w-3.5" />,
        onSelect: () => actMany(selected, "restore"),
      });
    }
    paneActions.push({
      key: "delete",
      label: "Delete",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      destructive: true,
      onSelect: () => setConfirm(selectedTemplates),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Templates"
        title="Templates"
        description="Published custom templates appear in the member library. Built-in templates are code-managed."
        actions={
          <Button onClick={() => open("new")}>
            <Plus className="h-4 w-4" /> Create template
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {initial.length ? (
          <Table minWidth="min-w-[740px]">
            <thead>
              <tr>
                <Th className="w-10">
                  <Checkbox
                    aria-label="Select all templates"
                    checked={allSelected}
                    onChange={(e) =>
                      setSelected(e.target.checked ? initial.map((template) => template.id) : [])
                    }
                  />
                </Th>
                <Th>Title</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th align="right">Questions</Th>
                <Th>Updated</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {initial.map((template) => (
                <Tr key={template.id}>
                  <Td>
                    <Checkbox
                      aria-label={`Select ${template.title}`}
                      checked={selected.includes(template.id)}
                      onChange={() => toggle(template.id)}
                    />
                  </Td>
                  <Td>
                    <span className="block max-w-[240px] truncate font-medium text-ink">{template.title}</span>
                    <span className="block max-w-[240px] truncate text-[10px] text-faint">
                      {template.description || "No description"}
                    </span>
                  </Td>
                  <Td><Badge tone="neutral">{template.category}</Badge></Td>
                  <Td><StatusBadge status={template.status} /></Td>
                  <Td align="right" className="tabular-nums text-muted">{template.questions.length}</Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted">{formatDate(template.updatedAt)}</Td>
                  <Td>
                    <RowMenu
                      label={`Actions for ${template.title}`}
                      items={[
                        { label: "Edit / preview", icon: <Pencil className="h-3.5 w-3.5" />, onSelect: () => open(template) },
                        { label: "Duplicate", icon: <Copy className="h-3.5 w-3.5" />, onSelect: () => actMany([template.id], "duplicate") },
                        {
                          label: template.status === "published" ? "Unpublish" : template.status === "archived" ? "Restore" : "Publish",
                          icon:
                            template.status === "published" ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : template.status === "archived" ? (
                              <RotateCcw className="h-3.5 w-3.5" />
                            ) : (
                              <Globe2 className="h-3.5 w-3.5" />
                            ),
                          onSelect: () =>
                            actMany(
                              [template.id],
                              template.status === "published"
                                ? "unpublish"
                                : template.status === "archived"
                                  ? "restore"
                                  : "publish"
                            ),
                        },
                        ...(template.status !== "archived"
                          ? [
                              {
                                label: "Archive",
                                icon: <Archive className="h-3.5 w-3.5" />,
                                onSelect: () => actMany([template.id], "archive"),
                              },
                            ]
                          : []),
                        {
                          label: "Delete",
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          onSelect: () => setConfirm([template]),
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
        ) : (
          <div className="p-4">
            <EmptyState
              icon={<LayoutTemplate className="h-5 w-5" />}
              title="No custom templates yet"
              description="Create a template to publish it alongside the built-in library."
              action={<Button onClick={() => open("new")}><Plus className="h-4 w-4" /> Create template</Button>}
            />
          </div>
        )}
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit === "new" ? "Create template" : "Edit template"}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
            <Button loading={busy} onClick={save}>Save template</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Title" htmlFor="tpl-title">
            <Input id="tpl-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Description" htmlFor="tpl-desc">
            <Textarea id="tpl-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[70px]" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category" htmlFor="tpl-category">
              <Input id="tpl-category" value={category} onChange={(e) => setCategory(e.target.value)} />
            </Field>
            <Field label="Status" htmlFor="tpl-status">
              <Select id="tpl-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
          </div>
          <Field
            label="Question structure (JSON)"
            htmlFor="tpl-questions"
            hint="Validated server-side"
          >
            <Textarea
              id="tpl-questions"
              className="min-h-48 font-mono text-[11px]"
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
            />
          </Field>
          {error && <p className="text-[11.5px] text-danger">{error}</p>}
        </div>
      </Modal>

      <SelectionActionPane
        count={selected.length}
        actions={paneActions}
        onClear={() => setSelected([])}
        busy={busy}
        label={selected.length === 1 ? "template selected" : "templates selected"}
      />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && actMany(confirm.map((template) => template.id), "delete")}
        title={`Delete ${confirm?.length === 1 ? "this template" : `${confirm?.length ?? 0} templates`}?`}
        description="This removes the selected templates from the library. Forms created from them remain intact."
        confirmLabel="Delete template"
        destructive
        loading={busy}
      />
    </div>
  );
}
