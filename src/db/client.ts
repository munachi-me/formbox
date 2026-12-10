import { drizzle as drizzlePostgresJs } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

/**
 * Neon / PostgreSQL in production; embedded PGlite in single-process local dev.
 * postgres-js is used for Neon too because it supports real SQL transactions
 * (the Neon HTTP driver does not support interactive transactions).
 */
type PostgresJsDb = ReturnType<typeof drizzlePostgresJs<typeof schema>>;
type PgliteDb = ReturnType<typeof drizzlePglite<typeof schema>>;
export type Db = PostgresJsDb | PgliteDb;
const globalForDb = globalThis as unknown as { __formboxDb?: Db; __formboxPglite?: PGlite };
function createDb(): Db {
  const url = getEnv().DATABASE_URL_POOLED || getEnv().DATABASE_URL;
  if (url) {
    const client = postgres(url, { prepare: false, max: 5, idle_timeout: 20 });
    return drizzlePostgresJs(client, { schema });
  }
  const pglite = globalForDb.__formboxPglite ?? new PGlite({ dataDir: "./data/pglite" });
  globalForDb.__formboxPglite = pglite;
  return drizzlePglite(pglite, { schema });
}
export const db: Db = globalForDb.__formboxDb ?? createDb();
globalForDb.__formboxDb = db;
export async function runSql(sqlText: string): Promise<void> {
  const url = getEnv().DATABASE_URL;
  if (url) {
    const client = postgres(url, { prepare: false });
    try { await client.unsafe(sqlText); } finally { await client.end(); }
    return;
  }
  const pglite = globalForDb.__formboxPglite ?? new PGlite({ dataDir: "./data/pglite" });
  globalForDb.__formboxPglite = pglite;
  await pglite.waitReady;
  await pglite.exec(sqlText);
}
