"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FormTemplate } from "@/lib/templates";
import { TEMPLATE_CATEGORIES } from "@/lib/templates";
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
  Select,
} from "./ui";
import { SelectionActionPane, type SelectionAction } from "./SelectionActionPane";
import { TemplatePreview } from "./TemplatePreview";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Eye,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  LayoutTemplate,
  Plus,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  GraduationCap,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Users,
  HeartHandshake,
  HeartPulse,
  Sparkles,
  LayoutTemplate,
};

export function TemplateLibrary({
  templates,
  initialSearch = "",
}: {
  templates: FormTemplate[];
  initialSearch?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [preview, setPreview] = useState<FormTemplate | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState("featured");
  const [search, setSearch] = useState(initialSearch);

  const categories = ["All", ...TEMPLATE_CATEGORIES.filter((category) => templates.some((template) => template.category === category))];
  const filtered = templates.filter((template) => {
    const haystack = `${template.name} ${template.description} ${template.intendedUse} ${template.category}`.toLowerCase();
    return (filter === "All" || template.category === filter) && haystack.includes(search.toLowerCase());
  });
  const visible = [...filtered].sort((a, b) => {
    if (sort === "popular") return b.useCount - a.useCount || a.name.localeCompare(b.name);
    if (sort === "newest") return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    if (sort === "az") return a.name.localeCompare(b.name);
    return Number(b.featured) - Number(a.featured) || b.useCount - a.useCount || a.name.localeCompare(b.name);
  });
  const selectedTemplates = templates.filter((template) => selected.includes(template.id));
  const allVisibleSelected = visible.length > 0 && visible.every((template) => selected.includes(template.id));
  const featuredCount = templates.filter((template) => template.featured).length;

  const toggle = (id: string) =>
    setSelected((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]));

  const createMany = async (items: FormTemplate[]) => {
    if (!items.length || busy) return;
    setBusy(items.length === 1 ? items[0].id : "bulk");
    const created: string[] = [];
    const failed: { id: string; label: string; message: string }[] = [];
    for (const template of items) {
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
      label: selectedTemplates.length === 1 ? "Use template" : `Use ${selectedTemplates.length} templates`,
      icon: <Plus className="h-3.5 w-3.5" />,
      onSelect: () => createMany(selectedTemplates),
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Templates"
        title="Templates"
        description={`${templates.length} ready-to-edit forms across ${categories.length - 1} categories. Start with a proven structure, then make it yours.`}
        actions={
          <ButtonLink href="/dashboard/forms" variant="outline">
            Back to forms
          </ButtonLink>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Library</p>
          <p className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-ink">{templates.length}</p>
          <p className="text-[11px] text-muted">published templates</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Categories</p>
          <p className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-ink">{categories.length - 1}</p>
          <p className="text-[11px] text-muted">use cases covered</p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Featured</p>
          <p className="mt-1 flex items-center gap-1.5 text-[22px] font-semibold tracking-[-0.03em] text-ink">
            {featuredCount} <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          </p>
          <p className="text-[11px] text-muted">editor picks</p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-surface p-3 shadow-xs sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <Segmented
              value={filter}
              onChange={setFilter}
              options={categories.map((category) => ({ value: category, label: category }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search templates…"
              className="min-w-0 flex-1 sm:max-w-sm"
            />
            <div className="w-[128px] shrink-0">
              <Select value={sort} onChange={(e) => setSort(e.target.value)} className="h-9 w-full text-[12px]">
                <option value="featured">Featured</option>
                <option value="popular">Popular</option>
                <option value="newest">Newest</option>
                <option value="az">A–Z</option>
              </Select>
            </div>
          </div>
        </div>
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
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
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
              const Icon = ICONS[template.icon] ?? LayoutTemplate;
              return (
                <article
                  key={template.id}
                  className="lift group flex flex-col rounded-xl border border-line bg-surface p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Checkbox
                        aria-label={`Select ${template.name}`}
                        checked={selected.includes(template.id)}
                        onChange={() => toggle(template.id)}
                      />
                      {template.featured && <Badge tone="warning">Featured</Badge>}
                      <Badge tone="outline">{template.questions.length} Q</Badge>
                    </div>
                  </div>
                  <p className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                    {template.category}
                  </p>
                  <h2 className="mt-1 text-[14px] font-semibold tracking-[-0.01em] text-ink">
                    {template.name}
                  </h2>
                  <p className="mt-1.5 flex-1 text-[12px] leading-6 text-muted">{template.description}</p>
                  <div className="mt-3 flex items-center gap-3 text-[10.5px] text-faint">
                    <span>{template.questions.length} questions</span>
                    {template.useCount > 0 && <span>{template.useCount} uses</span>}
                  </div>
                  <div className="mt-4 flex gap-2 border-t border-line pt-3">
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
        size="xl"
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
        {preview && (
          <TemplatePreview
            title={preview.name}
            description={preview.description}
            questions={preview.questions}
          />
        )}
      </Modal>
    </div>
  );
}
