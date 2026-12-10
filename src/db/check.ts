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
  if (!env.DATABASE_URL) throw new Error("Set DATABASE_URL to the direct production database connection string before checking migrations.");
  for (const [label, url] of [["direct", env.DATABASE_URL], ["runtime pooled", env.DATABASE_URL_POOLED]] as const) {
    if (!url) continue;
    const client = postgres(url, { prepare: false, max: 1, connect_timeout: 10 });
    try {
      const missing = await inspectSchema(client);
      if (missing.length) throw new Error(`${label} connection is missing: ${missing.join(", ")}. Run npm run db:migrate with the correct direct DATABASE_URL.`);
      console.log(`${label} database schema is ready.`);
    } finally { await client.end(); }
  }
}
main().catch(error => {
  console.error("Database readiness check failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
