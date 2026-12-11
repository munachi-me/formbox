"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ConfirmDialog,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/Toast";
import { ShieldAlert, Trash2 } from "lucide-react";

export function MemberEditor({
  member,
}: {
  member: { id: string; name: string; email: string; suspended: boolean };
}) {
  const [name, setName] = useState(member.name);
  const [email, setEmail] = useState(member.email);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function act(body: object, method = "PATCH") {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/members/${member.id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "PATCH" ? { body: JSON.stringify(body) } : {}),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast("Member updated");
      if (method === "DELETE") router.push("/admin/members");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <Panel title="Account controls" description="Edits are audited.">
      <div className="space-y-4">
        <Field label="Name" htmlFor="member-name">
          <Input id="member-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="member-email">
          <Input id="member-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button size="sm" onClick={() => act({ name, email })} loading={busy}>
          Save profile
        </Button>

        <div className="space-y-2 border-t border-line pt-4">
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() => act({ suspended: !member.suspended })}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {member.suspended ? "Reactivate account" : "Suspend account"}
          </Button>
          <Button size="sm" variant="danger" className="w-full" onClick={() => setConfirm(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete account
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => act({}, "DELETE")}
        title="Delete this member?"
        description={`All forms and responses owned by ${member.email} will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete account and data"
        destructive
        loading={busy}
      />
    </Panel>
  );
}

export function FormEditor({
  form,
}: {
  form: { id: string; title: string; description: string; status: string };
}) {
  const [title, setTitle] = useState(form.title);
  const [description, setDescription] = useState(form.description);
  const [status, setStatus] = useState(form.status);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function act(body: object, method = "PATCH") {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/forms/${form.id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "PATCH" ? { body: JSON.stringify(body) } : {}),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast("Form updated");
      if (method === "DELETE") router.push("/admin/forms");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <Panel title="Form controls" description="Moderation actions are audited.">
      <div className="space-y-4">
        <Field label="Title" htmlFor="admin-form-title">
          <Input id="admin-form-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="admin-form-desc">
          <Textarea
            id="admin-form-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[76px]"
          />
        </Field>
        <Field label="Status" htmlFor="admin-form-status">
          <Select id="admin-form-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>
        </Field>
        <Button size="sm" loading={busy} onClick={() => act({ title, description, status })}>
          Save form
        </Button>
        <div className="border-t border-line pt-4">
          <Button size="sm" variant="danger" className="w-full" onClick={() => setConfirm(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete form
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => act({}, "DELETE")}
        title="Delete this form?"
        description="All responses to this form will be permanently deleted. This cannot be undone."
        confirmLabel="Delete form and responses"
        destructive
        loading={busy}
      />
    </Panel>
  );
}
