"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  RowMenu,
  SearchInput,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { useToast } from "@/components/Toast";
import { HardDrive, Trash2 } from "lucide-react";

export function StorageManager({
  files,
}: {
  files: { id: string; title: string; owner: string; size: number; mime: string; createdAt: string }[];
}) {
  const [confirm, setConfirm] = useState<string | null>(null);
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

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/storage/${confirm}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast("Cover deleted from storage and database");
      router.refresh();
      setConfirm(null);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete cover", "error");
    } finally {
      setBusy(false);
    }
  }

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
          <Table minWidth="min-w-[720px]">
            <thead>
              <tr>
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
                          onSelect: () => setConfirm(file.id),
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

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        title="Delete stored cover?"
        description="The object and its form reference will be removed from storage and the database."
        confirmLabel="Delete from storage"
        destructive
        loading={busy}
      />
    </>
  );
}
