"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormTemplate } from "@/lib/templates";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { ArrowRight, LayoutTemplate, LockKeyhole } from "lucide-react";

export function TemplateUsePanel({ template, signedIn }: { template: FormTemplate; signedIn: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const useTemplate = async () => {
    if (!signedIn) {
      router.push(`/register?template=${encodeURIComponent(template.slug)}&next=${encodeURIComponent("/dashboard/forms")}`);
      return;
    }
    setBusy(true);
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
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
      <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
        <LayoutTemplate className="h-3.5 w-3.5 text-brand-strong" />
        Ready to customise
      </div>
      <p className="mt-2 text-[12px] leading-6 text-muted">
        Copy this template into your workspace. You can edit every question, add fields, and publish when it is ready.
      </p>
      <Button className="mt-4 w-full" loading={busy} onClick={useTemplate}>
        {signedIn ? "Use this template" : "Create a free account to use it"}
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-canvas/60 px-2.5 py-2 text-[10.5px] leading-4 text-faint">
        <LockKeyhole className="mt-0.5 h-3 w-3 shrink-0" />
        <span>Free plan includes 3 forms and 100 responses per month. No card required.</span>
      </div>
      <div className="mt-3 text-center text-[10.5px] text-faint">
        <Link href="/templates" className="hover:text-ink">Browse all templates</Link>
      </div>
    </div>
  );
}
