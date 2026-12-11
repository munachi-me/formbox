"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TEMPLATES, type FormTemplate } from "@/lib/templates";
import { useToast } from "./Toast";
import {
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  Segmented,
} from "./ui";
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
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState(initialSearch);

  const categories = ["All", ...Array.from(new Set(all.map((t) => t.category)))];
  const visible = all.filter(
    (t) =>
      (filter === "All" || t.category === filter) &&
      `${t.name} ${t.description}`.toLowerCase().includes(search.toLowerCase())
  );

  const create = async (template: FormTemplate) => {
    setBusy(template.id);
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
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/dashboard/forms/${d.form.id}/builder`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create form", "error");
      setBusy(null);
    }
  };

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
                    onClick={() => create(template)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Use
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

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
            <Button loading={busy === preview?.id} onClick={() => preview && create(preview)}>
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
