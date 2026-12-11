"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { contactMessages } from "@/db/schema";
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  RowMenu,
  SearchInput,
  Select,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { SelectionActionPane, type SelectionAction } from "@/components/SelectionActionPane";
import { useToast } from "@/components/Toast";
import { formatDateTime } from "@/lib/utils";
import { Archive, Eye, Inbox, Mail, RotateCcw, Trash2 } from "lucide-react";

type Message = typeof contactMessages.$inferSelect;
type Status = Message["status"];

export function ContactInbox({ initial }: { initial: Message[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<Message | null>(null);
  const [confirm, setConfirm] = useState<Message[] | null>(null);
  const [busy, setBusy] = useState(false);

  const visible = initial.filter((message) => {
    const haystack = `${message.name} ${message.email} ${message.subject} ${message.message}`.toLowerCase();
    return (filter === "all" || message.status === filter) && haystack.includes(search.toLowerCase());
  });
  const selectedMessages = initial.filter((message) => selected.includes(message.id));
  const allSelected = visible.length > 0 && visible.every((message) => selected.includes(message.id));
  const toggle = (id: string) => setSelected((value) => value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);

  async function actMany(items: Message[], action: Status | "delete") {
    if (busy || !items.length) return;
    setBusy(true);
    let done = 0;
    const failed: string[] = [];
    for (const message of items) {
      try {
        const response = await fetch(`/api/admin/messages/${message.id}`, {
          method: action === "delete" ? "DELETE" : "PATCH",
          headers: action === "delete" ? undefined : { "Content-Type": "application/json" },
          body: action === "delete" ? undefined : JSON.stringify({ status: action }),
        });
        if (!response.ok) throw new Error("Action failed");
        done++;
      } catch {
        failed.push(message.subject);
      }
    }
    setBusy(false);
    setConfirm(null);
    setSelected([]);
    if (done) {
      toast(`${done} message${done === 1 ? "" : "s"} ${action === "delete" ? "deleted" : action === "archived" ? "archived" : action === "read" ? "marked read" : "marked new"}`);
      router.refresh();
    }
    if (failed.length) toast(`${failed.length} message${failed.length === 1 ? "" : "s"} could not be updated`, "error");
  }

  const paneActions: SelectionAction[] = [];
  if (selectedMessages.length === 1) {
    paneActions.push({ key: "view", label: "View message", icon: <Eye className="h-3.5 w-3.5" />, onSelect: () => setView(selectedMessages[0]) });
  }
  if (selectedMessages.some((message) => message.status !== "read")) {
    paneActions.push({ key: "read", label: "Mark read", icon: <Inbox className="h-3.5 w-3.5" />, onSelect: () => actMany(selectedMessages, "read") });
  }
  if (selectedMessages.some((message) => message.status !== "archived")) {
    paneActions.push({ key: "archive", label: "Archive", icon: <Archive className="h-3.5 w-3.5" />, onSelect: () => actMany(selectedMessages, "archived") });
  }
  if (selectedMessages.some((message) => message.status === "archived")) {
    paneActions.push({ key: "restore", label: "Restore", icon: <RotateCcw className="h-3.5 w-3.5" />, onSelect: () => actMany(selectedMessages, "new") });
  }
  paneActions.push({ key: "delete", label: "Delete", icon: <Trash2 className="h-3.5 w-3.5" />, destructive: true, onSelect: () => setConfirm(selectedMessages) });

  const tone = (status: Status) => status === "new" ? "brand" : status === "read" ? "neutral" : "outline";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Messages"
        title="Contact inbox"
        description="Messages sent through the public contact form. Stored server-side and visible only to administrators."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search messages…" className="w-full sm:w-64" />
          <Select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-9 w-[130px] shrink-0 text-[12px]">
            <option value="all">All messages</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="archived">Archived</option>
          </Select>
        </div>
        <p className="text-[11px] text-faint">{visible.length} of {initial.length} messages</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {visible.length ? (
          <Table minWidth="min-w-[760px]">
            <thead>
              <tr>
                <Th className="w-10">
                  <Checkbox
                    aria-label="Select all messages"
                    checked={allSelected}
                    onChange={(event) => setSelected(event.target.checked ? visible.map((message) => message.id) : [])}
                  />
                </Th>
                <Th>From</Th>
                <Th>Subject</Th>
                <Th>Status</Th>
                <Th>Received</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {visible.map((message) => (
                <Tr key={message.id}>
                  <Td>
                    <Checkbox aria-label={`Select ${message.subject}`} checked={selected.includes(message.id)} onChange={() => toggle(message.id)} />
                  </Td>
                  <Td>
                    <span className="block font-medium text-ink">{message.name}</span>
                    <span className="block max-w-[190px] truncate text-[10px] text-faint">{message.email}</span>
                  </Td>
                  <Td>
                    <button type="button" onClick={() => setView(message)} className="block max-w-[330px] truncate text-left text-[12px] font-medium text-ink hover:text-brand-strong">
                      {message.subject}
                    </button>
                    <span className="block max-w-[330px] truncate text-[10.5px] text-faint">{message.message}</span>
                  </Td>
                  <Td><Badge tone={tone(message.status)}>{message.status}</Badge></Td>
                  <Td className="whitespace-nowrap text-[11px] text-muted">{formatDateTime(message.createdAt)}</Td>
                  <Td>
                    <RowMenu
                      label={`Actions for ${message.subject}`}
                      items={[
                        { label: "View message", icon: <Eye className="h-3.5 w-3.5" />, onSelect: () => setView(message) },
                        message.status === "read"
                          ? { label: "Mark unread", icon: <Inbox className="h-3.5 w-3.5" />, onSelect: () => actMany([message], "new") }
                          : { label: "Mark read", icon: <Inbox className="h-3.5 w-3.5" />, onSelect: () => actMany([message], "read") },
                        message.status === "archived"
                          ? { label: "Restore", icon: <RotateCcw className="h-3.5 w-3.5" />, onSelect: () => actMany([message], "new") }
                          : { label: "Archive", icon: <Archive className="h-3.5 w-3.5" />, onSelect: () => actMany([message], "archived") },
                        { label: "Delete", icon: <Trash2 className="h-3.5 w-3.5" />, destructive: true, separator: true, onSelect: () => setConfirm([message]) },
                      ]}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="p-4">
            <EmptyState icon={<Inbox className="h-5 w-5" />} title="No messages" description={initial.length ? "No messages match this filter." : "Messages from the public contact form will appear here."} />
          </div>
        )}
      </div>

      <SelectionActionPane count={selected.length} actions={paneActions} onClear={() => setSelected([])} busy={busy} label={selected.length === 1 ? "message selected" : "messages selected"} />

      <Modal
        open={!!view}
        onClose={() => setView(null)}
        title={view?.subject ?? "Message"}
        description={view ? `From ${view.name} · ${view.email}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setView(null)}>Close</Button>
            {view && (
              <a href={`mailto:${view.email}?subject=${encodeURIComponent(`Re: ${view.subject}`)}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-[12px] font-medium text-brand-contrast hover:bg-brand-hover">
                <Mail className="h-3.5 w-3.5" /> Reply by email
              </a>
            )}
          </>
        }
      >
        {view && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
              <Badge tone={tone(view.status)}>{view.status}</Badge>
              <span>{formatDateTime(view.createdAt)}</span>
            </div>
            <div className="whitespace-pre-wrap rounded-xl border border-line bg-canvas/50 p-4 text-[13px] leading-6 text-ink">{view.message}</div>
            <p className="text-[10.5px] leading-5 text-faint">This message is stored in the FormBox database. Email delivery is not configured, so use the reply action to respond from your own mail app.</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && actMany(confirm, "delete")}
        title={`Delete ${confirm?.length === 1 ? "this message" : `${confirm?.length ?? 0} messages`}?`}
        description="This permanently removes the selected messages from the contact inbox."
        confirmLabel="Delete message"
        destructive
        loading={busy}
      />
    </div>
  );
}
