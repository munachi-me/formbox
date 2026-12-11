"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  RowMenu,
  SearchInput,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { SelectionActionPane, type SelectionAction } from "@/components/SelectionActionPane";
import { useToast } from "@/components/Toast";
import { HardDrive, Trash2 } from "lucide-react";

export function StorageManager({
  files,
}: {
  files: { id: string; title: string; owner: string; size: number; mime: string; createdAt: string }[];
}) {
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const visible = useMemo(
    () =>
      files.filter((f) =>
        `${f.title} ${f.owner} ${f.mime}`.toLowerCase().includes(query.toLowerCase())
      ),
    [files, query]
  );
  const allVisibleSelected = visible.length > 0 && visible.every((file) => selected.includes(file.id));
  const toggle = (id: string) =>
    setSelected((value) => (value.includes(id) ? value.filter((item) => item !== id) : [...value, id]));

  async function remove() {
    if (!confirm?.length || busy) return;
    setBusy(true);
    let done = 0;
    const failed: { id: string; label: string; message: string }[] = [];
    for (const id of confirm) {
      const file = files.find((item) => item.id === id);
      try {
        const r = await fetch(`/api/admin/storage/${id}`, { method: "DELETE" });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error ?? "Could not delete cover");
        done++;
      } catch (e) {
        failed.push({
          id,
          label: file?.title ?? id.slice(0, 8),
          message: e instanceof Error ? e.message : "Could not delete cover",
        });
      }
    }
    setBusy(false);
    setConfirm(null);
    setSelected(failed.map((item) => item.id));
    if (done) {
      toast(`${done} cover${done === 1 ? "" : "s"} deleted from storage`);
      router.refresh();
    }
    if (failed.length) {
      const names = failed.slice(0, 2).map((item) => `${item.label} (${item.message})`).join("; ");
      toast(
        `${failed.length} cover${failed.length === 1 ? "" : "s"} failed${done ? `, ${done} deleted` : ""}: ${names}${failed.length > 2 ? ` +${failed.length - 2} more` : ""}`,
        "error"
      );
    }
  }

  const paneActions: SelectionAction[] = [
    {
      key: "delete",
      label: selected.length === 1 ? "Delete cover" : "Delete covers",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      destructive: true,
      onSelect: () => setConfirm(selected),
    },
  ];

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search covers…"
          className="w-full sm:max-w-xs"
        />
        <Badge tone="neutral">{visible.length} objects</Badge>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
        {visible.length ? (
          <Table minWidth="min-w-[760px]">
            <thead>
              <tr>
                <Th className="w-10">
                  <Checkbox
                    aria-label="Select all covers"
                    checked={allVisibleSelected}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...new Set([...selected, ...visible.map((file) => file.id)])]
                          : selected.filter((id) => !visible.some((file) => file.id === id))
                      )
                    }
                  />
                </Th>
                <Th>Form</Th>
                <Th>Owner</Th>
                <Th>Type</Th>
                <Th>Size</Th>
                <Th>Uploaded / updated</Th>
                <Th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {visible.map((file) => (
                <Tr key={file.id}>
                  <Td>
                    <Checkbox
                      aria-label={`Select ${file.title}`}
                      checked={selected.includes(file.id)}
                      onChange={() => toggle(file.id)}
                    />
                  </Td>
                  <Td>
                    <Link
                      href={`/admin/forms/${file.id}`}
                      className="block max-w-[220px] truncate font-medium text-ink hover:text-brand-strong dark:hover:text-brand"
                    >
                      {file.title}
                    </Link>
                  </Td>
                  <Td className="max-w-[180px] truncate text-[11.5px] text-muted">{file.owner}</Td>
                  <Td><Badge tone="neutral">{file.mime.replace("image/", "").toUpperCase()}</Badge></Td>
                  <Td className="whitespace-nowrap tabular-nums text-muted">{(file.size / 1024).toFixed(1)} KB</Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-muted">{file.createdAt}</Td>
                  <Td>
                    <RowMenu
                      label={`Actions for ${file.title}`}
                      items={[
                        {
                          label: "Delete cover",
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          onSelect: () => setConfirm([file.id]),
                          destructive: true,
                        },
                      ]}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={<HardDrive className="h-5 w-5" />}
              title={files.length ? "No matching covers" : "No tracked cover objects"}
              description={
                files.length
                  ? "Try a different search."
                  : "Cover images uploaded to forms will appear here."
              }
              action={
                files.length ? (
                  <Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      <SelectionActionPane
        count={selected.length}
        actions={paneActions}
        onClear={() => setSelected([])}
        busy={busy}
        label={selected.length === 1 ? "cover selected" : "covers selected"}
      />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        title={`Delete ${confirm?.length === 1 ? "stored cover" : `${confirm?.length ?? 0} stored covers`}?`}
        description="The selected objects and their form references will be removed from storage and the database."
        confirmLabel="Delete from storage"
        destructive
        loading={busy}
      />
    </>
  );
}
