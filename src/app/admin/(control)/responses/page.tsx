import { monthStart } from "@/lib/usage";
import { adminData } from "@/lib/admin-data";
import { AdminTable } from "@/components/admin/AdminTable";
import { PageHeader, StatCard } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import { CalendarDays, Inbox, MessageSquare, UserRound } from "lucide-react";

export default async function Responses() {
  const { creators, allForms, allResponses, allAnswers } = await adminData();
  const week = new Date();
  week.setDate(week.getDate() - 6);
  const formTitles = Array.from(new Set(allForms.map((f) => f.title)));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Responses"
        title="All responses"
        description="Every submission across the platform, with moderation controls."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total responses" value={allResponses.length} icon={<Inbox className="h-3.5 w-3.5" />} detail="All time" tone="brand" />
        <StatCard label="This month" value={allResponses.filter((r) => r.submittedAt >= monthStart()).length} icon={<CalendarDays className="h-3.5 w-3.5" />} detail="Current UTC month" />
        <StatCard label="Last 7 days" value={allResponses.filter((r) => r.submittedAt >= week).length} icon={<MessageSquare className="h-3.5 w-3.5" />} detail="Rolling week" />
        <StatCard label="Anonymous" value={allResponses.filter((r) => !r.respondentEmail).length} icon={<UserRound className="h-3.5 w-3.5" />} detail="No email provided" />
      </div>

      <AdminTable
        columns={["Form", "Respondent", "Submitted", "Answers", "Owner"]}
        rows={allResponses.map((response) => {
          const form = allForms.find((f) => f.id === response.formId);
          return {
            id: response.id,
            href: `/admin/responses/${response.id}`,
            status: form?.title ?? "Deleted form",
            cells: [
              form?.title ?? "Deleted form",
              response.respondentEmail ?? "Anonymous",
              formatDateTime(response.submittedAt),
              String(allAnswers.filter((a) => a.responseId === response.id).length),
              creators.find((m) => m.id === form?.ownerId)?.email ?? "—",
            ],
          };
        })}
        filters={{ label: "forms", values: formTitles }}
        exportUrl="/api/admin/responses/export"
        actionKind="responses"
      />
    </div>
  );
}

export const metadata = { title: "Responses" };
