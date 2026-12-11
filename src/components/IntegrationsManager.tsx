"use client";

import { useState } from "react";
import Link from "next/link";
import type { Form } from "@/db/schema";
import type { SafeIntegration } from "@/lib/integrations";
import {
  Badge,
  Button,
  ButtonLink,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  Panel,
  StatCard,
  Switch,
  Table,
  Td,
  Th,
  Tr,
} from "./ui";
import { useToast } from "./Toast";
import { formatDateTime, timeAgo } from "@/lib/utils";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clipboard,
  Code2,
  Inbox,
  KeyRound,
  Mail,
  Plug,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  TriangleAlert,
  Webhook,
  XCircle,
} from "lucide-react";

type Delivery = {
  id: string;
  integrationId: string;
  responseId: string | null;
  eventType: string;
  status: string;
  attempts: number;
  responseStatus: number | null;
  lastError: string | null;
  createdAt: string | Date;
  integrationName: string;
  integrationType: string;
};

type Stats = { total: number; failures: number; success: number; last24h: number };

export function IntegrationsManager({
  form,
  initial,
  initialDeliveries,
  initialStats,
  emailConfigured,
}: {
  form: Form;
  initial: SafeIntegration[];
  initialDeliveries: Delivery[];
  initialStats: Stats;
  emailConfigured: boolean;
}) {
  const { toast } = useToast();
  const [integrations, setIntegrations] = useState(initial);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [stats, setStats] = useState(initialStats);
  const [type, setType] = useState<"webhook" | "email">("webhook");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [recipients, setRecipients] = useState("");
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function refresh() {
    const response = await fetch(`/api/forms/${form.id}/integrations`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      setIntegrations(data.integrations ?? []);
      setDeliveries(data.deliveries ?? []);
      setStats(data.stats ?? initialStats);
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${form.id}/integrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          type === "webhook"
            ? { type, name: name || "Response webhook", url }
            : { type, name: name || "Email notifications", recipients: recipients.split(/[\s,;]+/).filter(Boolean) }
        ),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not create integration");
      setSecret(data.secret ?? null);
      setName("");
      setUrl("");
      setRecipients("");
      toast(type === "webhook" ? "Webhook created. Copy its signing secret." : "Email notifications enabled");
      await refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not create integration", "error");
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${form.id}/integrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not update integration");
      if (data.secret) setSecret(data.secret);
      await refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not update integration", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteId) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${form.id}/integrations/${deleteId}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete integration");
      toast("Integration deleted");
      setDeleteId(null);
      await refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not delete integration", "error");
    } finally {
      setBusy(false);
    }
  }

  async function copySecret() {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/dashboard/forms/${form.id}/builder`} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to builder
        </Link>
        <PageHeader
          className="mt-3"
          eyebrow={`Forms / ${form.title}`}
          title="Integrations"
          description="Send each new response to your own tools. Webhooks are signed and every delivery is logged."
          actions={
            <>
              <ButtonLink href={`/dashboard/forms/${form.id}/embed`} variant="outline"><Code2 className="h-4 w-4" /> Embed</ButtonLink>
              <Button variant="outline" onClick={() => void refresh()}><RefreshCw className="h-4 w-4" /> Refresh</Button>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Deliveries" value={stats.total} icon={<Send className="h-3.5 w-3.5" />} detail="All time" tone="brand" />
        <StatCard label="Successful" value={stats.success} icon={<CheckCircle2 className="h-3.5 w-3.5" />} detail="Confirmed by endpoint" />
        <StatCard label="Failed" value={stats.failures} icon={<XCircle className="h-3.5 w-3.5" />} detail="After retries" />
        <StatCard label="Last 24 hours" value={stats.last24h} icon={<Inbox className="h-3.5 w-3.5" />} detail="Delivery attempts" />
      </div>

      {!emailConfigured ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 p-3.5 text-[11.5px] leading-5 text-amber-800 dark:text-amber-300">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Email notifications need <code className="font-mono">RESEND_API_KEY</code> and <code className="font-mono">EMAIL_FROM</code> in the server environment. You can still create the integration; deliveries are recorded as failed until email is configured.</span>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr] xl:items-start">
        <Panel title="Add an integration" description="Connect a webhook endpoint or notify recipients by email.">
          <form onSubmit={create} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setType("webhook")} className={`flex items-center gap-2 rounded-lg border p-3 text-left text-[12px] font-medium transition-colors ${type === "webhook" ? "border-brand/50 bg-brand-soft/40 text-ink" : "border-line text-muted hover:bg-subtle"}`}>
                <Webhook className="h-4 w-4" /> Webhook
              </button>
              <button type="button" onClick={() => setType("email")} className={`flex items-center gap-2 rounded-lg border p-3 text-left text-[12px] font-medium transition-colors ${type === "email" ? "border-brand/50 bg-brand-soft/40 text-ink" : "border-line text-muted hover:bg-subtle"}`}>
                <Mail className="h-4 w-4" /> Email
              </button>
            </div>
            <div>
              <Label htmlFor="integration-name">Name</Label>
              <Input id="integration-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={type === "webhook" ? "Production webhook" : "Response notifications"} />
            </div>
            {type === "webhook" ? (
              <div>
                <Label htmlFor="webhook-url">Endpoint URL</Label>
                <Input id="webhook-url" type="url" required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://api.example.com/formbox" />
                <p className="mt-1 text-[10px] leading-4 text-faint">Public HTTPS endpoint. Private and loopback addresses are blocked outside development.</p>
              </div>
            ) : (
              <div>
                <Label htmlFor="recipients" hint="Comma separated">Recipients</Label>
                <Input id="recipients" required value={recipients} onChange={(event) => setRecipients(event.target.value)} placeholder="ops@example.com, founder@example.com" />
              </div>
            )}
            <Button type="submit" loading={busy}><Plus className="h-4 w-4" /> Add integration</Button>
          </form>
        </Panel>

        <Panel title="How webhooks are signed" description="Verify every request before trusting it.">
          <div className="space-y-3 text-[11.5px] leading-5 text-muted">
            <p>Each request includes a JSON body and an HMAC-SHA256 signature in the <code className="rounded bg-subtle px-1 py-0.5 font-mono text-[10px]">X-FormBox-Signature</code> header.</p>
            <pre className="overflow-x-auto rounded-lg border border-line bg-canvas p-3 font-mono text-[10.5px] leading-5 text-ink">{`const expected = crypto
  .createHmac("sha256", secret)
  .update(rawBody)
  .digest("hex");

if (signature !== \`sha256=\${expected}\`) {
  return response.status(401);
}`}</pre>
            <p className="flex items-start gap-1.5 text-[10.5px] text-faint"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Secrets are encrypted at rest and shown only once. Rotate a secret if it may have leaked.</p>
          </div>
        </Panel>
      </div>

      <Panel title="Connected integrations" description={`${integrations.length} configured`} flush>
        {integrations.length ? (
          <ul className="divide-y divide-line">
            {integrations.map((integration) => {
              const config = integration.config as { url?: string; recipients?: string[] };
              return (
                <li key={integration.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                      {integration.type === "webhook" ? <Webhook className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[12.5px] font-semibold text-ink">{integration.name}</p>
                        <Badge tone={integration.enabled ? "success" : "neutral"} dot>{integration.enabled ? "Active" : "Paused"}</Badge>
                        {integration.lastDelivery ? (
                          <Badge tone={integration.lastDelivery.status === "success" ? "success" : integration.lastDelivery.status === "failed" ? "danger" : "neutral"}>
                            {integration.lastDelivery.status}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[10.5px] text-faint">{integration.type === "webhook" ? config.url : config.recipients?.join(", ")}</p>
                      {integration.lastDelivery?.lastError ? <p className="mt-0.5 line-clamp-1 text-[10px] text-danger">{integration.lastDelivery.lastError}</p> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">
                    <Switch label="" checked={integration.enabled} onChange={(value) => void patch(integration.id, { enabled: value })} />
                    {integration.type === "webhook" ? (
                      <Button size="sm" variant="outline" onClick={() => void patch(integration.id, { rotateSecret: true })}><RefreshCw className="h-3.5 w-3.5" /> Rotate secret</Button>
                    ) : null}
                    <Button size="sm" variant="ghost" onClick={() => setDeleteId(integration.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-4"><EmptyState icon={<Plug className="h-5 w-5" />} title="No integrations yet" description="Add a webhook or email notification above." /></div>
        )}
      </Panel>

      <Panel title="Delivery history" description="Latest attempts, retries, and failures" flush>
        {deliveries.length ? (
          <Table minWidth="min-w-[680px]">
            <thead><tr><Th>Integration</Th><Th>Status</Th><Th>Attempts</Th><Th>Response</Th><Th>Error</Th><Th align="right">When</Th></tr></thead>
            <tbody>
              {deliveries.map((delivery) => (
                <Tr key={delivery.id}>
                  <Td><span className="font-medium text-ink">{delivery.integrationName}</span><span className="ml-1.5 text-[10px] uppercase tracking-wide text-faint">{delivery.integrationType}</span></Td>
                  <Td><Badge tone={delivery.status === "success" ? "success" : delivery.status === "failed" ? "danger" : "neutral"} dot>{delivery.status}</Badge></Td>
                  <Td className="tabular-nums text-muted">{delivery.attempts}</Td>
                  <Td className="tabular-nums text-muted">{delivery.responseStatus ?? "—"}</Td>
                  <Td className="max-w-[260px] truncate text-[11px] text-muted">{delivery.lastError ?? "—"}</Td>
                  <Td align="right" className="whitespace-nowrap text-[11px] text-muted"><span title={formatDateTime(delivery.createdAt)}>{timeAgo(delivery.createdAt)}</span></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="px-5 py-10 text-center text-[12px] text-muted">Deliveries appear after the first response arrives.</div>
        )}
      </Panel>

      <Modal open={!!secret} onClose={() => setSecret(null)} title="Copy your webhook secret" description="This value is shown once. Store it in your endpoint's environment." size="md">
        <div className="space-y-3">
          <div className="rounded-lg border border-line bg-canvas p-3 font-mono text-[11px] break-all text-ink">{secret}</div>
          <Button onClick={copySecret}>{copied ? <Check className="h-4 w-4" /> : <Clipboard className="h-4 w-4" />} {copied ? "Copied" : "Copy secret"}</Button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={remove} title="Delete this integration?" description="New responses will stop being delivered. Delivery history is removed as well." confirmLabel="Delete integration" destructive loading={busy} />
    </div>
  );
}
