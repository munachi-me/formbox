import type { Sql } from "postgres";

/** Required schema for the deployed app. Check structure, not merely a migrations table. */
export const requiredTables = ["users", "forms", "questions", "responses", "answers", "audit_events", "admin_login_attempts", "managed_templates", "contact_messages", "platform_settings", "plans"] as const;
export const requiredColumns = {
  users: ["plan_id", "suspended_at"],
  forms: ["cover_key", "cover_mime", "cover_size"],
  responses: ["ip_hash", "submitted_at"],
  managed_templates: ["slug", "intended_use", "icon", "featured", "use_count", "settings"],
  contact_messages: ["name", "email", "subject", "message", "ip_hash", "status", "created_at"],
} as const;

export async function inspectSchema(sql: Pick<Sql, "unsafe">): Promise<string[]> {
  const missing: string[] = [];
  for (const table of requiredTables) {
    // to_regclass uses the active schema/search_path, matching runtime queries.
    const rows = await sql.unsafe<{ name: string | null }[]>("select to_regclass($1)::text as name", [table]);
    if (!rows[0]?.name) missing.push(table);
  }
  for (const [table, columns] of Object.entries(requiredColumns)) {
    if (missing.includes(table)) continue;
    const rows = await sql.unsafe<{ column_name: string }[]>(
      "select column_name from information_schema.columns where table_schema = current_schema() and table_name = $1", [table]
    );
    const present = new Set(rows.map(row => row.column_name));
    for (const column of columns) if (!present.has(column)) missing.push(`${table}.${column}`);
  }
  return missing;
}
