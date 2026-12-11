import { monthStart } from "@/lib/usage";
import { adminData } from "@/lib/admin-data";
import { AdminTable } from "@/components/admin/AdminTable";
import { PageHeader, StatCard } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { ShieldCheck, UserPlus, Users, UserX } from "lucide-react";

export default async function Members() {
  const { members, allForms, allResponses } = await adminData();
  const week = new Date();
  week.setDate(week.getDate() - 6);
  const newThisWeek = members.filter((m) => m.createdAt >= week).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Members"
        title="Members"
        description="Manage access, profiles, plans, and member activity."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total members" value={members.length} icon={<Users className="h-3.5 w-3.5" />} detail="All registered accounts" tone="brand" />
        <StatCard label="Active" value={members.filter((m) => !m.suspendedAt).length} icon={<ShieldCheck className="h-3.5 w-3.5" />} detail="Can sign in and build" />
        <StatCard label="Suspended" value={members.filter((m) => m.suspendedAt).length} icon={<UserX className="h-3.5 w-3.5" />} detail="Sessions invalidated" />
        <StatCard label="New this week" value={newThisWeek} icon={<UserPlus className="h-3.5 w-3.5" />} detail="Since 7 days ago" />
      </div>

      <AdminTable
        columns={["Member", "Email", "Plan", "Joined", "Forms", "Responses / month", "Stored", "Storage", "Status"]}
        rows={members.map((member) => {
          const forms = allForms.filter((f) => f.ownerId === member.id);
          const ids = new Set(forms.map((f) => f.id));
          const responses = allResponses.filter((r) => ids.has(r.formId));
          return {
            id: member.id,
            href: `/admin/members/${member.id}`,
            status: member.suspendedAt ? "suspended" : "active",
            cells: [
              member.name,
              member.email,
              member.planId,
              formatDate(member.createdAt),
              String(forms.length),
              String(responses.filter((r) => r.submittedAt >= monthStart()).length),
              String(responses.length),
              `${(forms.reduce((n, f) => n + (f.coverSize ?? 0), 0) / 1048576).toFixed(1)} MB`,
              member.suspendedAt ? "suspended" : "active",
            ],
          };
        })}
        filters={{ label: "status", values: ["active", "suspended"] }}
        bulkAction={{
          label: "Suspend",
          method: "PATCH",
          path: "/api/admin/members/:id",
          body: { suspended: true },
        }}
        actionKind="members"
      />
    </div>
  );
}

export const metadata = { title: "Members" };
