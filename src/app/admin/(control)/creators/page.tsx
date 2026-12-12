import { monthStart } from "@/lib/usage";
import { adminData } from "@/lib/admin-data";
import { AdminTable } from "@/components/admin/AdminTable";
import { PageHeader, StatCard } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { ShieldCheck, UserPlus, Users, UserX } from "lucide-react";

export default async function Creators() {
  const { creators, allForms, allResponses } = await adminData();
  const week = new Date();
  week.setDate(week.getDate() - 6);
  const newThisWeek = creators.filter((m) => m.createdAt >= week).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Creators"
        title="Creators"
        description="Manage access, profiles, plans, and creator activity."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total creators" value={creators.length} icon={<Users className="h-3.5 w-3.5" />} detail="All registered accounts" tone="brand" />
        <StatCard label="Active" value={creators.filter((m) => !m.suspendedAt).length} icon={<ShieldCheck className="h-3.5 w-3.5" />} detail="Can sign in and build" />
        <StatCard label="Suspended" value={creators.filter((m) => m.suspendedAt).length} icon={<UserX className="h-3.5 w-3.5" />} detail="Sessions invalidated" />
        <StatCard label="New this week" value={newThisWeek} icon={<UserPlus className="h-3.5 w-3.5" />} detail="Since 7 days ago" />
      </div>

      <AdminTable
        columns={["Creator", "Email", "Plan", "Joined", "Forms", "Responses / month", "Stored", "Storage", "Status"]}
        rows={creators.map((creator) => {
          const forms = allForms.filter((f) => f.ownerId === creator.id);
          const ids = new Set(forms.map((f) => f.id));
          const responses = allResponses.filter((r) => ids.has(r.formId));
          return {
            id: creator.id,
            href: `/admin/creators/${creator.id}`,
            status: creator.suspendedAt ? "suspended" : "active",
            cells: [
              creator.name,
              creator.email,
              creator.planId,
              formatDate(creator.createdAt),
              String(forms.length),
              String(responses.filter((r) => r.submittedAt >= monthStart()).length),
              String(responses.length),
              `${(forms.reduce((n, f) => n + (f.coverSize ?? 0), 0) / 1048576).toFixed(1)} MB`,
              creator.suspendedAt ? "suspended" : "active",
            ],
          };
        })}
        filters={{ label: "status", values: ["active", "suspended"] }}
        actionKind="creators"
      />
    </div>
  );
}

export const metadata = { title: "Creators" };
