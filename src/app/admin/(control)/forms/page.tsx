import { adminData } from "@/lib/admin-data";
import { AdminTable } from "@/components/admin/AdminTable";
import { PageHeader, StatCard } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { Archive, FileEdit, Files, Globe2 } from "lucide-react";

export default async function Forms() {
  const { members, allForms, allResponses } = await adminData();
  const count = (status: string) => allForms.filter((f) => f.status === status).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Forms"
        title="All forms"
        description="Forms across every workspace, with moderation actions."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total forms" value={allForms.length} icon={<Files className="h-3.5 w-3.5" />} detail="Across all members" tone="brand" />
        <StatCard label="Published" value={count("published")} icon={<Globe2 className="h-3.5 w-3.5" />} detail="Publicly reachable" />
        <StatCard label="Drafts" value={count("draft")} icon={<FileEdit className="h-3.5 w-3.5" />} detail="Not yet published" />
        <StatCard label="Archived" value={count("archived")} icon={<Archive className="h-3.5 w-3.5" />} detail="Removed from active work" />
      </div>

      <AdminTable
        columns={["Form", "Owner", "Status", "Responses", "Created", "Updated"]}
        rows={allForms.map((form) => ({
          id: form.id,
          href: `/admin/forms/${form.id}`,
          status: form.status,
          cells: [
            form.title,
            members.find((m) => m.id === form.ownerId)?.email ?? "Deleted owner",
            form.status,
            String(allResponses.filter((r) => r.formId === form.id).length),
            formatDate(form.createdAt),
            formatDate(form.updatedAt),
          ],
        }))}
        filters={{ label: "status", values: ["draft", "published", "archived"] }}
        bulkAction={{
          label: "Archive",
          method: "PATCH",
          path: "/api/admin/forms/:id",
          body: { status: "archived" },
        }}
        actionKind="forms"
      />
    </div>
  );
}

export const metadata = { title: "Forms" };
