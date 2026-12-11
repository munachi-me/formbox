"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { managedTemplates } from "@/db/schema";
import {
  Badge,
  Button,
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
import { useToast } from "@/components/Toast";
import { formatDate } from "@/lib/utils";
import { LayoutTemplate, Pencil, Plus, Trash2 } from "lucide-react";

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
  const [confirm, setConfirm] = useState<Template | null>(null);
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

  async function action(template: Template, method: "PATCH" | "POST" | "DELETE", body?: object) {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/templates/${template.id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      toast("Template updated");
      setConfirm(null);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusy(false);
    }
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
          <Table minWidth="min-w-[700px]">
            <thead>
              <tr>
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
                        { label: "Duplicate", icon: <Plus className="h-3.5 w-3.5" />, onSelect: () => action(template, "POST") },
                        {
                          label: template.status === "published" ? "Unpublish" : "Publish",
                          onSelect: () =>
                            action(template, "PATCH", {
                              status: template.status === "published" ? "draft" : "published",
                            }),
                        },
                        { label: "Archive", onSelect: () => action(template, "PATCH", { status: "archived" }) },
                        {
                          label: "Delete",
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          onSelect: () => setConfirm(template),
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

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && action(confirm, "DELETE")}
        title="Delete template?"
        description="This removes the template from the library. Forms created from it remain intact."
        confirmLabel="Delete template"
        destructive
        loading={busy}
      />
    </div>
  );
}
