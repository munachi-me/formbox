"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfirmDialog, Label, Select } from "@/components/ui";
import { useToast } from "@/components/Toast";

export function PlanAssignment({ creatorId, current }: { creatorId: string; current: string }) {
  const [plan, setPlan] = useState(current);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function save() {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/creators/${creatorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Update failed");
      toast("Plan updated");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed", "error");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <div>
      <Label htmlFor="plan-select" hint="Audited">Assigned plan</Label>
      <div className="flex gap-2">
        <Select
          id="plan-select"
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          aria-label="Assigned plan"
        >
          {["free", "pro", "business"].map((id) => (
            <option key={id} value={id} className="capitalize">
              {id}
            </option>
          ))}
        </Select>
        <Button
          size="md"
          onClick={() => setConfirm(true)}
          disabled={busy || plan === current}
          loading={busy}
        >
          Assign
        </Button>
      </div>
      <p className="mt-1.5 text-[10.5px] text-faint">
        Plan changes are recorded with the previous and new plan.
      </p>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={save}
        title={`Assign the ${plan} plan?`}
        description={`This changes the account's server-enforced entitlements from ${current} to ${plan}. The change is recorded in the activity log.`}
        confirmLabel="Assign plan"
        loading={busy}
      />
    </div>
  );
}
