"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TEMPLATES, type FormTemplate } from "@/lib/templates";
import { useToast } from "./Toast";
import {
  Badge,
  Button,
  ButtonLink,
  Checkbox,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  Segmented,
} from "./ui";
import { SelectionActionPane, type SelectionAction } from "./SelectionActionPane";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Eye,
  GraduationCap,
  Mail,
  MessageSquare,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";

const ICONS = [Mail, CalendarDays, MessageSquare, Briefcase, GraduationCap, ClipboardList, Star, ShoppingBag];

export function TemplateLibrary({
  custom = [],
  initialSearch = "",
}: {
  custom?: FormTemplate[];
  initialSearch?: string;
}) {
  const all = [...TEMPLATES, ...custom];
  const router = useRouter();
  const { toast } = useToast();
  const [preview, setPreview] = useState<FormTemplate | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState(initialSearch);

  const categories = ["All", ...Array.from(new Set(all.map((t) => t.category)))];
  const visible = all.filter(
    (t) =>
      (filter === "All" || t.category === filter) &&
      `${t.name} ${t.description}`.toLowerCase().includes(search.toLowerCase())
  );
  const selectedTemplates = all.filter((template) => selected.includes(template.id));
  const allVisibleSelected =
    visible.length > 0 && visible.every((template) => selected.includes(template.id));

  const toggle = (id: string) =>
    setSelected((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]));

  const createMany = async (templates: FormTemplate[]) => {
    if (!templates.length || busy) return;
    setBusy(templates.length === 1 ? templates[0].id : "bulk");
    const created: string[] = [];
    const failed: { id: string; label: string; message: string }[] = [];
    for (const template of templates) {
      try {
        const r = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: template.name,
            description: template.description,
            templateId: template.id,
          }),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error ?? "Could not create form");
        created.push(data.form.id);
      } catch (e) {
        failed.push({
          id: template.id,
          label: template.name,
          message: e instanceof Error ? e.message : "Could not create form",
        });
      }
    }
    setBusy(null);
    setSelected(failed.map((item) => item.id));
    if (created.length === 1) {
      toast("Form created from template");
      router.push(`/dashboard/forms/${created[0]}/builder`);
    } else if (created.length > 1) {
      toast(`${created.length} forms created from templates`);
      router.push("/dashboard/forms");
    }
    if (failed.length) {
      const names = failed.slice(0, 2).map((item) => `${item.label} (${item.message})`).join("; ");
      toast(
        `${failed.length} template${failed.length === 1 ? "" : "s"} failed${created.length ? `, ${created.length} created` : ""}: ${names}${failed.length > 2 ? ` +${failed.length - 2} more` : ""}`,
        "error"
      );
    }
  };

  const paneActions: SelectionAction[] = [];
  if (selectedTemplates.length === 1) {
    paneActions.push({
      key: "preview",
      label: "Preview",
      icon: <Eye className="h-3.5 w-3.5" />,
      onSelect: () => setPreview(selectedTemplates[0]),
    });
  }
  if (selectedTemplates.length) {
    paneActions.push({
      key: "use",
      label:
        selectedTemplates.length === 1
          ? "Use template"
          : `Use ${selectedTemplates.length} templates`,
      icon: <Plus className="h-3.5 w-3.5" />,
      onSelect: () => createMany(selectedTemplates),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Templates"
        title="Templates"
        description="A head start on your next form. Every template is fully editable."
        actions={
          <ButtonLink href="/dashboard/forms" variant="outline">
            Back to forms
          </ButtonLink>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={categories.map((category) => ({ value: category, label: category }))}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search templates…"
          className="w-full sm:w-56"
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No matching templates"
          description="Try another category or search term."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setFilter("All");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-muted">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox
                aria-label="Select all visible templates"
                checked={allVisibleSelected}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...new Set([...selected, ...visible.map((template) => template.id)])]
                      : selected.filter((id) => !visible.some((template) => template.id === id))
                  )
                }
              />
              Select page
            </label>
            <span className="tabular-nums text-faint">
              {visible.length} template{visible.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((template) => {
            const Icon = ICONS[TEMPLATES.indexOf(template) % ICONS.length] ?? ClipboardList;
            const isCustom = custom.some((c) => c.id === template.id);
            return (
              <article
                key={template.id}
                className="lift flex flex-col rounded-xl border border-line bg-surface p-5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Checkbox
                      aria-label={`Select ${template.name}`}
                      checked={selected.includes(template.id)}
                      onChange={() => toggle(template.id)}
                    />
                    {isCustom && <Badge tone="brand">Custom</Badge>}
                    <Badge tone="outline">{template.questions.length} questions</Badge>
                  </div>
                </div>
                <p className="mt-5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                  {template.category}
                </p>
                <h2 className="mt-1 text-[14px] font-semibold tracking-[-0.01em] text-ink">
                  {template.name}
                </h2>
                <p className="mt-1.5 flex-1 text-[12px] leading-6 text-muted">{template.description}</p>
                <div className="mt-5 flex gap-2 border-t border-line pt-4">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setPreview(template)}>
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    loading={busy === template.id}
                    onClick={() => createMany([template])}
                  >
                    <Plus className="h-3.5 w-3.5" /> Use
                  </Button>
                </div>
              </article>
            );
            })}
          </div>
        </>
      )}

      <SelectionActionPane
        count={selected.length}
        actions={paneActions}
        onClear={() => setSelected([])}
        busy={busy !== null}
        label={selected.length === 1 ? "template selected" : "templates selected"}
      />

      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        title={preview?.name ?? "Template"}
        description={preview?.description}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreview(null)}>
              Close
            </Button>
            <Button loading={busy === preview?.id} onClick={() => preview && createMany([preview])}>
              Use this template <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {preview?.questions.map((q, i) => (
            <div key={i} className="rounded-lg border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[12.5px] font-medium text-ink">
                  <span className="mr-1.5 font-mono text-[10px] text-faint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {q.title}
                  {q.required && <span className="ml-1 text-danger">*</span>}
                </p>
                <Badge tone="neutral">{q.type.replaceAll("_", " ")}</Badge>
              </div>
              {q.options.length > 0 && (
                <p className="mt-1.5 pl-7 text-[11px] leading-5 text-muted">{q.options.join(" · ")}</p>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
