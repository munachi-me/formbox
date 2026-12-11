/** Apply idempotent SQL migrations in order, then verify the effective schema.
 * Hosted PostgreSQL migrations require a DIRECT DATABASE_URL; pooled-only
 * deployments must fail closed instead of accidentally mutating local PGlite.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";
import postgres from "postgres";
import { inspectSchema } from "./readiness";

async function main() {
  loadEnvConfig(process.cwd());
  // Migration/readiness CLI needs database credentials only, not the runtime
  // AUTH_SECRET or administrator credentials.
  const env = {
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    DATABASE_URL_POOLED: process.env.DATABASE_URL_POOLED || undefined,
  };
  for (const url of [env.DATABASE_URL, env.DATABASE_URL_POOLED]) {
    if (!url) continue;
    const parsed = new URL(url);
    if (!["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Database URL must use the PostgreSQL protocol.");
  }
  if (!env.DATABASE_URL && env.DATABASE_URL_POOLED) {
    throw new Error("DATABASE_URL (direct connection) is required for migrations. A pooled-only URL cannot be used; local fallback has been refused.");
  }
  if (!env.DATABASE_URL && (process.env.VERCEL || process.env.CI || process.env.NODE_ENV === "production") && process.env.FORMBOX_LOCAL_TEST !== "1") {
    throw new Error("DATABASE_URL (direct connection) is required for deployed migrations. Local PGlite fallback has been refused.");
  }
  const dir = join(process.cwd(), "drizzle");
  const files = (await readdir(dir)).filter(f => /^\d+_[\w-]+\.sql$/.test(f)).sort();
  if (!files.length) throw new Error("No SQL migrations found in drizzle/.");
  if (env.DATABASE_URL) {
    const client = postgres(env.DATABASE_URL, { prepare: false, max: 1, connect_timeout: 10 });
    try {
      // Reserve a single physical connection: the advisory lock spans the
      // entire migration sequence, including the verification query.
      const sql = await client.reserve();
      try {
        await sql.unsafe("select pg_advisory_lock(hashtext('formbox_schema_migrations'))");
        try {
          for (const file of files) {
            const text = await readFile(join(dir, file), "utf8");
            console.log(`Applying ${file}…`);
            await sql.unsafe("begin");
            try {
              await sql.unsafe(text);
              await sql.unsafe("commit");
            } catch (error) {
              await sql.unsafe("rollback").catch(() => {});
              throw error;
            }
          }
          const missing = await inspectSchema(sql);
          if (missing.length) throw new Error(`Schema verification failed: missing ${missing.join(", ")}. Check the connection target and migration privileges.`);
        } finally {
          await sql.unsafe("select pg_advisory_unlock(hashtext('formbox_schema_migrations'))");
        }
      } finally { sql.release(); }
    } finally { await client.end(); }
  } else {
    // Embedded PostgreSQL is for single-process local development only.
    // Stop the application server before using the same PGlite data directory.
    const { runSql } = await import("./client");
    for (const file of files) {
      console.log(`Applying ${file}…`);
      await runSql(await readFile(join(dir, file), "utf8"));
    }
    const { db } = await import("./client");
    const { sql: raw } = await import("drizzle-orm");
    // Same checks as hosted mode, via Drizzle's PGlite connection.
    for (const table of ["platform_settings", "plans", "admin_login_attempts", "managed_templates", "form_pages", "form_events", "auth_attempts", "form_integrations", "integration_deliveries"] as const) {
      const rows = await db.execute(raw`select to_regclass(${table})::text as name`);
      if (!("rows" in rows ? rows.rows[0]?.name : rows[0]?.name)) throw new Error(`Schema verification failed: missing ${table}`);
    }
  }
  console.log(`Done. Applied ${files.length} migration(s); schema verified.`);
  process.exit(0);
}
main().catch(error => {
  // Do not print connection strings or full driver errors containing secrets.
  console.error("Migration failed:", error instanceof Error ? error.message : "Unknown error");
  process.exit(1);
});
