import { describe,it,expect } from "vitest";
import { monthStart,nextMonth } from "./usage";

describe("UTC calendar response periods",()=>{
 it("crosses the year boundary in UTC",()=>{
  const date=new Date("2026-12-31T23:59:59.999Z");
  expect(monthStart(date).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  expect(nextMonth(date).toISOString()).toBe("2027-01-01T00:00:00.000Z");
 });
});
