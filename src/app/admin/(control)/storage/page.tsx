import { adminData } from "@/lib/admin-data";
import { getEnv } from "@/lib/env";
import { StorageManager } from "@/components/admin/StorageManager";
import { Alert, PageHeader, StatCard } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { HardDrive, Image as ImageIcon, Server, ShieldCheck } from "lucide-react";

export default async function Storage() {
  const { creators, allForms } = await adminData();
  const env = getEnv();
  const withCovers = allForms.filter((f) => f.coverKey);
  const bytes = withCovers.reduce((n, f) => n + (f.coverSize ?? 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Storage"
        title="Storage"
        description="Cover image objects tracked in the database and private object storage."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Tracked objects" value={withCovers.length} icon={<ImageIcon className="h-3.5 w-3.5" />} detail="Forms with a cover" tone="brand" />
        <StatCard label="Tracked size" value={`${(bytes / 1048576).toFixed(2)} MB`} icon={<HardDrive className="h-3.5 w-3.5" />} detail="Sum of recorded sizes" />
        <StatCard label="Storage backend" value={env.S3_BUCKET ? "S3" : "Off"} icon={<Server className="h-3.5 w-3.5" />} detail={env.S3_BUCKET ?? "Not configured"} />
        <StatCard label="Access model" value="Private" icon={<ShieldCheck className="h-3.5 w-3.5" />} detail="Signed reads only" />
      </div>

      {!env.S3_BUCKET && (
        <Alert tone="warning">
          Object storage is not configured. Cover uploads are disabled and existing covers cannot be
          served.
        </Alert>
      )}

      <StorageManager
        files={withCovers.map((form) => ({
          id: form.id,
          title: form.title,
          owner: creators.find((m) => m.id === form.ownerId)?.email ?? "Deleted owner",
          size: form.coverSize ?? 0,
          mime: form.coverMime ?? "image/*",
          createdAt: formatDate(form.updatedAt),
        }))}
      />

      <p className="text-[10.5px] leading-5 text-faint">
        Deleting a cover removes the object from storage and clears the reference on the form. The
        database stores only object keys, MIME types, and sizes.
      </p>
    </div>
  );
}

export const metadata = { title: "Storage" };
