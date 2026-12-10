import { db } from "@/db/client";
import { auditEvents } from "@/db/schema";
import { desc } from "drizzle-orm";
import { AdminTable } from "@/components/admin/AdminTable";
import { formatDateTime } from "@/lib/utils";
export default async function Activity(){const events=await db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(500);return <div><div className="mb-6"><p className="text-xs text-zinc-500">Platform / Activity</p><h1 className="mt-1 text-2xl font-semibold">Activity logs</h1><p className="mt-1 text-sm text-zinc-500">Latest 500 recorded events. Read-only audit trail.</p></div><AdminTable columns={["Event","Actor","Target","Result","Timestamp"]} rows={events.map(e=>({id:e.id,status:e.result,cells:[e.eventType,e.actorType+(e.actorId?` · ${e.actorId.slice(0,12)}`:""),e.targetType+(e.targetId?` · ${e.targetId.slice(0,12)}`:""),e.result,formatDateTime(e.createdAt)]}))} filters={{label:"result",values:["success","failed"]}}/></div>}
