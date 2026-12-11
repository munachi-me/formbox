"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "./ui";
import { useToast } from "./Toast";

export function NewFormButton({
  label = "Create form",
  variant = "primary",
  size = "md",
  className,
}: {
  label?: string;
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const r = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled form", description: "" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.push(`/dashboard/forms/${d.form.id}/builder`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create form", "error");
      setBusy(false);
    }
  }

  return (
    <Button onClick={create} loading={busy} variant={variant} size={size} className={className}>
      <Plus className="h-4 w-4" />
      {label}
    </Button>
  );
}
