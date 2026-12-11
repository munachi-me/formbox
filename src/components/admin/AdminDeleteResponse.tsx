"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfirmDialog } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { Trash2 } from "lucide-react";

export function AdminDeleteResponse({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function remove() {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/responses/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Could not delete response");
      toast("Response deleted");
      router.replace("/admin/responses");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Deletion failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 className="h-3.5 w-3.5" /> Delete response
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        title="Delete response?"
        description="All answers for this response will be permanently removed."
        confirmLabel="Delete permanently"
        destructive
        loading={busy}
      />
    </>
  );
}
