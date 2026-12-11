"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanFeatures, PlanLimits } from "@/db/schema";
import { Button, Input, Label, Switch } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { Check } from "lucide-react";

const LIMIT_KEYS: (keyof PlanLimits)[] = [
  "forms",
  "publishedForms",
  "questions",
  "monthlyResponses",
  "storedResponses",
  "fileQuestions",
  "fileBytes",
  "storageBytes",
];

const FEATURE_KEYS: (keyof PlanFeatures)[] = [
  "basicAnalytics",
  "csvExport",
  "advancedAnalytics",
  "removeBranding",
  "customThemes",
  "teams",
];

const LIMIT_LABELS: Record<keyof PlanLimits, { label: string; hint?: string }> = {
  forms: { label: "Forms" },
  publishedForms: { label: "Published forms" },
  questions: { label: "Questions per form" },
  monthlyResponses: { label: "Responses per month" },
  storedResponses: { label: "Retained responses" },
  fileQuestions: { label: "File questions" },
  fileBytes: { label: "File bytes", hint: "Per file" },
  storageBytes: { label: "Cover storage", hint: "Bytes" },
};

const FEATURE_LABELS: Record<keyof PlanFeatures, string> = {
  basicAnalytics: "Basic analytics",
  csvExport: "CSV export",
  advancedAnalytics: "Advanced analytics",
  removeBranding: "Remove branding",
  customThemes: "Custom themes",
  teams: "Team workflows",
};

export function PlanEditor({
  id,
  limits,
  features,
}: {
  id: string;
  limits: PlanLimits;
  features: PlanFeatures;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [l, setL] = useState<PlanLimits>(
    () => Object.fromEntries(LIMIT_KEYS.map((key) => [key, limits[key]])) as PlanLimits
  );
  const [f, setF] = useState<PlanFeatures>(
    () => Object.fromEntries(FEATURE_KEYS.map((key) => [key, features[key]])) as PlanFeatures
  );
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, limits: l, features: f }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast("Entitlements saved and recorded in activity");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div>
        <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-faint">
          Limits
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {LIMIT_KEYS.map((key) => (
            <div key={key}>
              <Label htmlFor={`${id}-${key}`} hint={LIMIT_LABELS[key]?.hint}>
                {LIMIT_LABELS[key]?.label ?? key}
              </Label>
              <Input
                id={`${id}-${key}`}
                type="number"
                min="0"
                max="1000000000000"
                required
                value={l[key]}
                onChange={(e) => setL({ ...l, [key]: Number(e.target.value) })}
              />
              {(key === "fileBytes" || key === "storageBytes") && (
                <p className="mt-1 text-[10px] tabular-nums text-faint">
                  ≈ {(l[key] / 1048576).toFixed(l[key] % 1048576 === 0 ? 0 : 1)} MB
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-faint">
          Features
        </p>
        <div className="grid gap-x-6 gap-y-1 rounded-lg border border-line bg-canvas/40 p-3 sm:grid-cols-2">
          {FEATURE_KEYS.map((key) => (
            <Switch
              key={key}
              label={FEATURE_LABELS[key] ?? key}
              checked={f[key]}
              onChange={(value) => setF({ ...f, [key]: value })}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-line pt-4">
        <Button type="submit" loading={busy} size="sm">
          <Check className="h-3.5 w-3.5" /> Save entitlements
        </Button>
        <p className="text-[10.5px] text-faint">
          Changes apply immediately to every account on this plan.
        </p>
      </div>
    </form>
  );
}
