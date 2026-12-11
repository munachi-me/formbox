"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormTemplate } from "@/lib/templates";
import { TEMPLATE_CATEGORIES } from "@/lib/templates";
import { useToast } from "@/components/Toast";
import { Badge, Button, EmptyState, Modal, SearchInput, Select } from "@/components/ui";
import { TemplatePreview } from "@/components/TemplatePreview";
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
  Search,
  Sparkles,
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

export function PublicTemplateGallery({
  templates,
  signedIn,
  initialCategory = "All",
}: {
  templates: FormTemplate[];
  signedIn: boolean;
  initialCategory?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(
    initialCategory === "All" || (TEMPLATE_CATEGORIES as readonly string[]).includes(initialCategory)
      ? initialCategory
      : "All"
  );
  const [sort, setSort] = useState("featured");
  const [preview, setPreview] = useState<FormTemplate | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const categories = ["All", ...TEMPLATE_CATEGORIES.filter((item) => templates.some((template) => template.category === item))];
  const filtered = templates.filter((template) => {
    const haystack = `${template.name} ${template.description} ${template.intendedUse} ${template.category}`.toLowerCase();
    return (category === "All" || template.category === category) && haystack.includes(search.toLowerCase());
  });
  const visible = [...filtered].sort((a, b) => {
    if (sort === "popular") return b.useCount - a.useCount || a.name.localeCompare(b.name);
    if (sort === "newest") return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    if (sort === "az") return a.name.localeCompare(b.name);
    return Number(b.featured) - Number(a.featured) || b.useCount - a.useCount || a.name.localeCompare(b.name);
  });

  const startTemplate = async (template: FormTemplate) => {
    if (!signedIn) {
      router.push(`/register?template=${encodeURIComponent(template.slug)}&next=${encodeURIComponent("/dashboard/forms")}`);
      return;
    }
    if (busy) return;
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
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error ?? "Could not create form");
      toast("Form created from template");
      router.push(`/dashboard/forms/${data.form.id}/builder`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not create form", "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    category === item
                      ? "bg-ink text-canvas"
                      : "text-muted hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search 70 templates…"
                  className="w-full pl-8"
                />
              </div>
              <div className="w-[126px] shrink-0">
                <Select value={sort} onChange={(event) => setSort(event.target.value)} className="h-9 w-full text-[12px]">
                  <option value="featured">Featured</option>
                  <option value="popular">Popular</option>
                  <option value="newest">Newest</option>
                  <option value="az">A–Z</option>
                </Select>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
            <span>{visible.length} templates</span>
            <span className="hidden sm:inline">Every template is fully editable after you copy it.</span>
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No templates match"
          description="Try a different search term or category."
          action={
            <Button variant="outline" onClick={() => { setSearch(""); setCategory("All"); }}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                    {template.featured && <Badge tone="warning">Featured</Badge>}
                    <Badge tone="outline">{template.questions.length} Q</Badge>
                  </div>
                </div>
                <p className="mt-4 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                  {template.category}
                </p>
                <h2 className="mt-1 text-[14px] font-semibold tracking-[-0.01em] text-ink">
                  <Link href={`/templates/${template.slug}`} className="hover:text-brand-strong">
                    {template.name}
                  </Link>
                </h2>
                <p className="mt-1.5 flex-1 text-[12px] leading-6 text-muted">{template.description}</p>
                <div className="mt-3 flex items-center gap-3 text-[10.5px] text-faint">
                  <span>{template.questions.length} question{template.questions.length === 1 ? "" : "s"}</span>
                  {template.useCount > 0 && <span>{template.useCount} use{template.useCount === 1 ? "" : "s"}</span>}
                </div>
                <div className="mt-4 flex gap-2 border-t border-line pt-3">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setPreview(template)}>
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </Button>
                  <Button size="sm" className="flex-1" loading={busy === template.id} onClick={() => startTemplate(template)}>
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
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreview(null)}>Close</Button>
            {preview && (
              <Link href={`/templates/${preview.slug}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[12px] font-medium text-ink hover:bg-subtle">
                Full details <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Button loading={busy === preview?.id} onClick={() => preview && startTemplate(preview)}>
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
    </>
  );
}
