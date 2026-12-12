"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfirmDialog, Field, Input, Panel, Switch } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { Save } from "lucide-react";

type Settings = {
  registration_open: boolean;
  maintenance_mode: boolean;
  max_cover_bytes: number;
};

export function SettingsManager({ initial }: { initial: Settings }) {
  const [data, setData] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const update = (patch: Partial<Settings>) => setData((v) => ({ ...v, ...patch }));

  async function save() {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      toast("Platform settings saved");
      setConfirm(false);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <Panel title="Access & availability" description="These settings affect real application behavior.">
        <div className="divide-y divide-line">
          <div className="pb-3">
            <Switch
              label="Allow registration"
              description="When off, new creator sign-ups are rejected."
              checked={data.registration_open}
              onChange={(v) => update({ registration_open: v })}
            />
          </div>
          <div className="py-3">
            <Switch
              label="Maintenance mode"
              description="When on, public form submissions return a maintenance message."
              checked={data.maintenance_mode}
              onChange={(v) => update({ maintenance_mode: v })}
            />
          </div>
          <div className="pt-4">
            <Field
              label="Maximum cover image size"
              htmlFor="max-cover"
              hint="Bytes · max 4,194,304"
            >
              <Input
                id="max-cover"
                type="number"
                min={1024}
                max={4194304}
                value={data.max_cover_bytes}
                onChange={(e) => update({ max_cover_bytes: Number(e.target.value) })}
              />
            </Field>
            <p className="mt-1.5 text-[10.5px] text-faint">
              Currently {(data.max_cover_bytes / 1024 / 1024).toFixed(2)} MB. The storage pipeline
              still enforces its own 4 MB per-cover limit.
            </p>
          </div>
        </div>
        <Button onClick={() => setConfirm(true)} className="mt-5" size="sm">
          <Save className="h-3.5 w-3.5" /> Review and save
        </Button>
      </Panel>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={save}
        title="Apply platform settings?"
        description="Registration and maintenance changes take effect immediately for visitors. This action is recorded in the activity log."
        confirmLabel="Apply changes"
        loading={busy}
      />
    </div>
  );
}
