"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChartNoAxesCombined,
  CornerDownLeft,
  Files,
  LayoutDashboard,
  LayoutTemplate,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

type FormItem = { id: string; title: string; status: string };

const PAGES = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "My forms", href: "/dashboard/forms", icon: Files },
  { label: "Templates", href: "/dashboard/templates", icon: LayoutTemplate },
  { label: "Analytics", href: "/dashboard/analytics", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Create a new form", href: "__create", icon: Plus },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [forms, setForms] = useState<FormItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setLoading(true);
    fetch("/api/forms")
      .then((r) => (r.ok ? r.json() : { forms: [] }))
      .then((d) => setForms(d.forms ?? []))
      .catch(() => setForms([]))
      .finally(() => setLoading(false));
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();
  const pageResults = useMemo(
    () => PAGES.filter((p) => !q || p.label.toLowerCase().includes(q)),
    [q]
  );
  const formResults = useMemo(
    () => forms.filter((f) => !q || f.title.toLowerCase().includes(q)).slice(0, 6),
    [forms, q]
  );

  if (!open) return null;

  const go = async (href: string) => {
    onClose();
    if (href !== "__create") {
      router.push(href);
      return;
    }
    try {
      const r = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled form", description: "" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/dashboard/forms/${d.form.id}/builder`);
    } catch {
      router.push("/dashboard/forms");
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search FormBox">
      <div className="animate-fade-in absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-scale-in relative w-full max-w-lg overflow-hidden rounded-xl border border-line bg-elevated shadow-lg">
        <div className="flex items-center gap-2.5 border-b border-line px-3.5">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search forms and pages…"
            className="h-11 w-full bg-transparent text-[13px] text-ink placeholder:text-faint focus:outline-none"
          />
          <kbd className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[9.5px] text-faint">esc</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-1.5">
          {pageResults.length > 0 && (
            <>
              <p className="px-2 pb-1 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-faint">
                Go to
              </p>
              {pageResults.map((page) => (
                <button
                  key={page.href}
                  onClick={() => go(page.href)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[12.5px] text-ink transition-colors hover:bg-subtle"
                >
                  <page.icon className="h-3.5 w-3.5 text-muted" />
                  {page.label}
                  <ArrowRight className="ml-auto h-3 w-3 text-faint" />
                </button>
              ))}
            </>
          )}
          {formResults.length > 0 && (
            <>
              <p className="px-2 pb-1 pt-3 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-faint">
                Forms
              </p>
              {formResults.map((form) => (
                <button
                  key={form.id}
                  onClick={() => go(`/dashboard/forms/${form.id}/builder`)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[12.5px] text-ink transition-colors hover:bg-subtle"
                >
                  <Files className="h-3.5 w-3.5 text-muted" />
                  <span className="min-w-0 flex-1 truncate">{form.title}</span>
                  <span className="text-[10px] capitalize text-faint">{form.status}</span>
                </button>
              ))}
            </>
          )}
          {!loading && pageResults.length === 0 && formResults.length === 0 && (
            <p className="px-2 py-8 text-center text-[12px] text-muted">No matches for “{query}”.</p>
          )}
          {loading && (
            <p className="px-2 py-8 text-center text-[12px] text-muted">Loading forms…</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-line bg-subtle/40 px-3.5 py-2 text-[10px] text-faint">
          <span>Jump to a page or form</span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" /> select
          </span>
        </div>
      </div>
    </div>
  );
}

export function CommandTrigger({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-[12px] text-faint shadow-xs transition-colors hover:border-line-strong hover:text-muted",
        className
      )}
    >
      <Search className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Search…</span>
      <kbd className="ml-2 hidden items-center gap-0.5 rounded border border-line bg-subtle px-1 py-0.5 font-mono text-[9px] sm:inline-flex">
        ⌘K
      </kbd>
    </button>
  );
}
