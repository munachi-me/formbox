/**
 * Migration runner.
 *
 * Applies every SQL file in ./drizzle/*.sql in filename order.
 * Idempotent: each migration uses CREATE TABLE IF NOT EXISTS / CREATE INDEX
 * IF NOT EXISTS, so it is safe to run repeatedly.
 *
 * Usage: npm run db:migrate
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";

async function main() {
  loadEnvConfig(process.cwd());
  // Dynamic import ensures the connection uses environment loaded above.
  const { runSql } = await import("./client");
  const dir = join(process.cwd(), "drizzle");
  let files: string[] = [];
  try {
    files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  } catch {
    console.error("No drizzle/ directory found. Nothing to migrate.");
    process.exit(1);
  }
  if (files.length === 0) {
    console.log("No migrations found.");
    return;
  }
  for (const file of files) {
    const sql = await readFile(join(dir, file), "utf8");
    console.log(`Applying ${file}…`);
    await runSql(sql);
  }
  console.log(`Done. Applied ${files.length} migration(s).`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
