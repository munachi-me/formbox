import Link from "next/link";
import { usageFor } from "@/lib/usage";
import { Badge, ButtonLink, Panel, Progress } from "./ui";

const FIELDS = [
  { label: "Forms", key: "forms", limit: "forms", note: "" },
  { label: "Published forms", key: "publishedForms", limit: "publishedForms", note: "" },
  { label: "Responses this month", key: "monthlyResponses", limit: "monthlyResponses", note: "Resets on the 1st (UTC)" },
  { label: "Stored responses", key: "storedResponses", limit: "storedResponses", note: "" },
  { label: "Cover storage", key: "storageBytes", limit: "storageBytes", note: "" },
] as const;

function formatValue(key: string, value: number) {
  return key === "storageBytes" ? `${(value / 1048576).toFixed(1)} MB` : String(value);
}

const FEATURE_LABELS = {
  basicAnalytics: "Analytics",
  csvExport: "CSV export",
  advancedAnalytics: "Advanced analytics",
  removeBranding: "No branding",
  customThemes: "Custom themes",
  ai: "AI assist",
  teams: "Teams",
} as const;

export async function UsagePanel({ userId }: { userId: string }) {
  const { plan, usage, limits, features } = await usageFor(userId);
  const warning = FIELDS.some((field) => {
    const max = limits[field.limit];
    return max > 0 && usage[field.key] / max >= 0.75;
  });
  const included = (Object.keys(FEATURE_LABELS) as (keyof typeof FEATURE_LABELS)[]).filter(
    (key) => features[key]
  );

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          Plan & usage
          <Badge tone="brand" className="capitalize">{plan}</Badge>
          {warning && <Badge tone="warning">Near limit</Badge>}
        </span>
      }
      description="Live usage aggregated from your actual forms and responses."
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const value = usage[field.key];
          const max = limits[field.limit];
          const ratio = max > 0 ? value / max : 0;
          const tone = ratio >= 1 ? "danger" : ratio >= 0.85 ? "warning" : "brand";
          return (
            <div key={field.key}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11.5px] text-muted">{field.label}</span>
                <span className="text-[11.5px] font-medium tabular-nums text-ink">
                  {formatValue(field.key, value)}
                  <span className="text-faint"> / {formatValue(field.key, max)}</span>
                </span>
              </div>
              <Progress className="mt-1.5" value={ratio} tone={tone} />
              {ratio >= 0.85 && (
                <p className={`mt-1 text-[10.5px] ${ratio >= 1 ? "text-danger" : "text-warning"}`}>
                  {ratio >= 1 ? "Limit reached." : "Approaching limit."}{" "}
                  <Link href="/pricing" className="underline underline-offset-2">See plans</Link>
                </p>
              )}
              {field.note && ratio < 0.85 && (
                <p className="mt-1 text-[10.5px] text-faint">{field.note}</p>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 border-t border-line pt-3">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint">
          Included in your plan
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {included.map((key) => (
            <span
              key={key}
              className="rounded-md border border-line bg-subtle px-2 py-1 text-[10.5px] font-medium text-muted"
            >
              {FEATURE_LABELS[key]}
            </span>
          ))}
        </div>
        <ButtonLink href="/pricing" variant="soft" size="sm" className="mt-3 w-full">
          Explore more plans
        </ButtonLink>
      </div>
    </Panel>
  );
}
