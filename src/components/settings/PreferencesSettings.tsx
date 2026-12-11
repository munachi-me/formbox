"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, LayoutGrid, List, Monitor, Moon, Palette, Sun } from "lucide-react";
import { Button, Field, Panel, Select } from "@/components/ui";
import { useToast } from "@/components/Toast";
import {
  DATE_FORMAT_OPTIONS,
  FORM_SORT_OPTIONS,
  type UserPreferenceValues,
} from "@/lib/preferences-shared";
import { applyThemePreference, storeThemePreference } from "@/lib/theme";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light" as const, label: "Light", icon: Sun, description: "Bright surfaces and dark text." },
  { value: "dark" as const, label: "Dark", icon: Moon, description: "Low-light surfaces with soft contrast." },
  { value: "system" as const, label: "System", icon: Monitor, description: "Follow your device appearance." },
];

export function PreferencesSettings({
  initial,
  timezones,
}: {
  initial: UserPreferenceValues;
  timezones: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const timezoneOptions = useMemo(() => {
    const list = new Set(timezones);
    list.add("UTC");
    list.add(initial.timezone);
    return [...list].sort((a, b) => a.localeCompare(b));
  }, [timezones, initial.timezone]);

  const currentTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: values.timezone,
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date());
    } catch {
      return "UTC";
    }
  }, [values.timezone]);

  function set<K extends keyof UserPreferenceValues>(key: K, value: UserPreferenceValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not save your preferences.");
      storeThemePreference(values.theme);
      applyThemePreference(values.theme);
      toast("Preferences saved.");
      router.refresh();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Could not save your preferences.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Panel title="Appearance" description="Applies across the dashboard, settings, and admin workspace.">
        <div className="grid gap-2 sm:grid-cols-3">
          {THEMES.map((theme) => {
            const Icon = theme.icon;
            const selected = values.theme === theme.value;
            return (
              <label
                key={theme.value}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors",
                  selected ? "border-brand/40 bg-brand-soft/60" : "border-line bg-surface hover:bg-subtle/60"
                )}
              >
                <input
                  type="radio"
                  name="theme"
                  value={theme.value}
                  checked={selected}
                  onChange={() => set("theme", theme.value)}
                  className="mt-0.5 h-3.5 w-3.5 accent-brand"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink"><Icon className="h-3.5 w-3.5 text-muted" /> {theme.label}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-4 text-muted">{theme.description}</span>
                </span>
                {selected && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-brand" />}
              </label>
            );
          })}
        </div>
      </Panel>

      <Panel title="Time and date" description="Used for dates, times, and activity across your workspace.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Timezone" htmlFor="settings-timezone" hint="IANA timezone">
            <Select id="settings-timezone" value={values.timezone} onChange={(event) => set("timezone", event.target.value)}>
              {timezoneOptions.map((timeZone) => (
                <option key={timeZone} value={timeZone}>{timeZone.replaceAll("_", " ")}</option>
              ))}
            </Select>
          </Field>
          <Field label="Date format" htmlFor="settings-date-format" hint="Example shown below">
            <Select id="settings-date-format" value={values.dateFormat} onChange={(event) => set("dateFormat", event.target.value as UserPreferenceValues["dateFormat"])}>
              {DATE_FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label} — {option.example}</option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-line bg-subtle/40 px-3 py-2.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5 text-faint" /> Local time: <strong className="font-medium text-ink">{currentTime}</strong></span>
          <span>Preview: <strong className="font-medium text-ink">{formatDate(new Date(), { timeZone: values.timezone, dateFormat: values.dateFormat })}</strong></span>
        </div>
      </Panel>

      <Panel title="Forms workspace" description="Defaults applied when you open your forms list.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default sort order" htmlFor="settings-form-sort">
            <Select id="settings-form-sort" value={values.defaultFormSort} onChange={(event) => set("defaultFormSort", event.target.value as UserPreferenceValues["defaultFormSort"])}>
              {FORM_SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Default layout" htmlFor="settings-form-view">
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "list" as const, label: "List", icon: List },
                { value: "grid" as const, label: "Grid", icon: LayoutGrid },
              ].map((view) => (
                <label key={view.value} className={cn("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium", values.defaultFormsView === view.value ? "border-brand/40 bg-brand-soft/60 text-ink" : "border-line bg-surface text-muted hover:bg-subtle")}>
                  <input type="radio" name="forms-view" value={view.value} checked={values.defaultFormsView === view.value} onChange={() => set("defaultFormsView", view.value)} className="h-3.5 w-3.5 accent-brand" />
                  <view.icon className="h-3.5 w-3.5" /> {view.label}
                </label>
              ))}
            </div>
          </Field>
        </div>
      </Panel>

      {error ? <p role="alert" className="text-[11.5px] text-danger">{error}</p> : null}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" loading={busy} disabled={!dirty}>Save preferences</Button>
        {dirty && <span className="text-[10.5px] text-faint">Unsaved changes</span>}
        <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-faint"><Palette className="h-3 w-3" /> Stored per account</span>
      </div>
    </form>
  );
}
