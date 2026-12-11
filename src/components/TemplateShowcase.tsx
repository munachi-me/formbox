"use client";

import { useState } from "react";
import Link from "next/link";
import type { FormTemplate } from "@/lib/templates";
import { Badge, Button, ButtonLink, Modal, Segmented } from "./ui";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Mail,
  MessageSquare,
  ShoppingBag,
  Star,
} from "lucide-react";

const ICONS = [Mail, CalendarDays, MessageSquare, Briefcase, GraduationCap, ClipboardList, Star, ShoppingBag];

export function TemplateShowcase({ templates, signedIn }: { templates: FormTemplate[]; signedIn?: boolean }) {
  const [preview, setPreview] = useState<FormTemplate | null>(null);
  const templateHref = (template?: FormTemplate) =>
    signedIn
      ? template
        ? `/dashboard/templates?q=${encodeURIComponent(template.name)}`
        : "/dashboard/templates"
      : "/register";
  const [filter, setFilter] = useState("All");
  const categories = ["All", ...Array.from(new Set(templates.map((t) => t.category)))];
  const visible = templates.filter((t) => filter === "All" || t.category === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <p className="text-[11.5px] text-muted">
          <span className="tabular-nums">{visible.length}</span> templates · fully editable
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((template) => {
          const Icon = ICONS[templates.indexOf(template) % ICONS.length] ?? ClipboardList;
          return (
            <article
              key={template.id}
              className="lift group flex flex-col rounded-xl border border-line bg-surface p-5 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                  <Icon className="h-4 w-4" />
                </span>
                <Badge tone="outline">{template.questions.length} questions</Badge>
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
                  Preview
                </Button>
                <ButtonLink href={templateHref(template)} size="sm" className="flex-1">
                  Use template
                </ButtonLink>
              </div>
            </article>
          );
        })}
      </div>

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
            <ButtonLink href={templateHref(preview ?? undefined)}>
              Start with this template <ArrowRight className="h-3.5 w-3.5" />
            </ButtonLink>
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
        {!signedIn && (
          <p className="mt-4 text-center text-[11px] text-faint">
            Need a workspace first?{" "}
            <Link href="/register" className="text-brand-strong underline underline-offset-4 dark:text-brand">
              Create a free account
            </Link>
            .
          </p>
        )}
      </Modal>
    </div>
  );
}
