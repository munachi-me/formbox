import { describe, it, expect } from "vitest";
import { inspectSchema, requiredTables, requiredColumns } from "./readiness";
import type { Sql } from "postgres";

function fakeSchema(tables: string[], columns: Record<string, string[]>) {
  return {
    async unsafe(query: string, params: string[]) {
      if (query.includes("to_regclass")) return [{ name: tables.includes(params[0]) ? params[0] : null }];
      return (columns[params[0]] ?? []).map(column_name => ({ column_name }));
    },
  } as unknown as Pick<Sql, "unsafe">;
}

describe("deployment schema readiness", () => {
  const all = [...requiredTables];
  const columns = Object.fromEntries(Object.entries(requiredColumns).map(([table, names]) => [table, [...names]]));
  it("detects an unmigrated admin schema and plans", async () => {
    const schema = fakeSchema(all.filter(name => !["platform_settings", "plans"].includes(name)), columns);
    expect(await inspectSchema(schema)).toEqual(["platform_settings", "plans"]);
  });
  it("detects a partially applied migration", async () => {
    expect(await inspectSchema(fakeSchema(all, { ...columns, users: ["suspended_at"] }))).toEqual(
      requiredColumns.users.filter((column) => column !== "suspended_at").map((column) => `users.${column}`)
    );
  });
  it("accepts all required tables and columns", async () => {
    expect(await inspectSchema(fakeSchema(all, columns))).toEqual([]);
  });
});
