"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectionAction = {
  key: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  title?: string;
};

export function SelectionActionPane({
  count,
  actions,
  onClear,
  busy = false,
  label = "selected",
}: {
  count: number;
  actions: SelectionAction[];
  onClear: () => void;
  busy?: boolean;
  label?: string;
}) {
  const [mounted, setMounted] = React.useState(false);
  const [visible, setVisible] = React.useState(count > 0);
  const [leaving, setLeaving] = React.useState(false);
  const lastContent = React.useRef({ count, actions });

  React.useEffect(() => setMounted(true), []);

  if (count > 0) lastContent.current = { count, actions };

  React.useEffect(() => {
    if (count > 0) {
      setVisible(true);
      setLeaving(false);
      return;
    }
    if (!visible) return;
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
      setLeaving(false);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [count, visible]);

  if (!mounted || !visible) return null;

  const content = count > 0 ? { count, actions } : lastContent.current;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5">
      <div
        role="toolbar"
        aria-label={`${content.count} ${label} actions`}
        aria-hidden={leaving}
        className={cn(
          "pointer-events-auto flex max-h-[min(60vh,calc(100vh-1.5rem))] max-w-[min(96vw,920px)] flex-wrap items-center gap-1 overflow-y-auto rounded-2xl border border-line bg-elevated/95 p-1.5 shadow-[0_18px_60px_-18px_rgba(0,0,0,0.45),0_2px_8px_rgba(0,0,0,0.08)] backdrop-blur-xl",
          leaving ? "pointer-events-none animate-selection-out" : "animate-selection-in"
        )}
      >
        <div className="flex items-center gap-2 py-1 pl-2 pr-1">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-brand-soft px-1.5 text-[11px] font-semibold tabular-nums text-brand-strong">
            {content.count}
          </span>
          <span className="text-[11.5px] font-medium text-ink">{label}</span>
          <button
            type="button"
            onClick={onClear}
            disabled={busy}
            aria-label="Clear selection"
            title="Clear selection"
            className="ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-faint transition-colors hover:bg-subtle hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden />

        {content.actions.map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={action.onSelect}
            disabled={busy || action.disabled}
            title={action.title ?? action.label}
            aria-label={action.label}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11.5px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
              action.destructive
                ? "text-danger hover:bg-danger/10"
                : "text-ink hover:bg-subtle"
            )}
          >
            <span className="shrink-0 opacity-75">{action.icon}</span>
            {action.label}
          </button>
        ))}

        {busy && (
          <span className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] text-muted" aria-live="polite">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Working…
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
