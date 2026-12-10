import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { requiredTables, requiredColumns } from "@/db/readiness";

export const dynamic = "force-dynamic";
/** External monitoring can probe this without receiving connection details. */
export async function GET() {
  try {
    for (const table of requiredTables) {
      const rows = await db.execute(sql`select to_regclass(${table})::text as name`);
      const list = "rows" in rows ? rows.rows : rows;
      if (!list[0]?.name) return NextResponse.json({ status: "unavailable", reason: "schema_migration_required" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    for (const [table, columns] of Object.entries(requiredColumns)) {
      const rows = await db.execute(sql`select column_name from information_schema.columns where table_schema = current_schema() and table_name = ${table}`);
      const list = "rows" in rows ? rows.rows : rows;
      const names = new Set(list.map(row => row.column_name));
      if (columns.some(column => !names.has(column))) return NextResponse.json({ status: "unavailable", reason: "schema_migration_required" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ status: "ready" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
