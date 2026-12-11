import { adminData } from "@/lib/admin-data";
import { AdminTable } from "@/components/admin/AdminTable";
import { PageHeader, StatCard } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import { Activity, CheckCircle2, CircleAlert, UserCog } from "lucide-react";

export default async function ActivityLog() {
  const { events } = await adminData();
  const success = events.filter((e) => e.result === "success").length;
  const failures = events.length - success;
  const adminEvents = events.filter((e) => e.actorType === "admin").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform / Activity"
        title="Activity logs"
        description="Immutable audit trail of platform and account events."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Recorded events" value={events.length} icon={<Activity className="h-3.5 w-3.5" />} detail="Most recent 500" tone="brand" />
        <StatCard label="Successful" value={success} icon={<CheckCircle2 className="h-3.5 w-3.5" />} detail="Completed actions" />
        <StatCard label="Failures" value={failures} icon={<CircleAlert className="h-3.5 w-3.5" />} detail="Rejected or failed" />
        <StatCard label="Admin actions" value={adminEvents} icon={<UserCog className="h-3.5 w-3.5" />} detail="Performed by admins" />
      </div>

      <AdminTable
        columns={["Event", "Actor", "Target", "Result", "Timestamp"]}
        rows={events.map((event) => ({
          id: event.id,
          status: event.result,
          searchText: `${event.eventType} ${event.actorType} ${event.actorId ?? ""} ${event.targetType ?? ""} ${event.targetId ?? ""}`,
          cells: [
            event.eventType,
            `${event.actorType}${event.actorId ? ` · ${event.actorId.slice(0, 10)}` : ""}`,
            event.targetType ? `${event.targetType}${event.targetId ? ` · ${event.targetId.slice(0, 10)}` : ""}` : "—",
            event.result,
            formatDateTime(event.createdAt),
          ],
        }))}
        filters={{ label: "results", values: ["success", "failure", "denied"] }}
        selectable={false}
      />
    </div>
  );
}

export const metadata = { title: "Activity" };
