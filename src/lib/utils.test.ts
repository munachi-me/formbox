import { describe, expect, it } from "vitest";
import { dateKeyInTimeZone, formatDate, formatDateTime, shiftDateKey } from "./utils";
import { isValidTimeZone, resolveTheme } from "./preferences-shared";

describe("timezone-aware date display", () => {
  const instant = new Date("2026-12-10T23:30:00.000Z");

  it("uses the selected timezone when grouping responses", () => {
    expect(dateKeyInTimeZone(instant, "Asia/Tokyo")).toBe("2026-12-11");
    expect(dateKeyInTimeZone(instant, "America/Los_Angeles")).toBe("2026-12-10");
  });

  it("honours ISO and regional date formats", () => {
    expect(formatDate(instant, { timeZone: "Asia/Tokyo", dateFormat: "iso" })).toBe("2026-12-11");
    expect(formatDate(instant, { timeZone: "Asia/Tokyo", dateFormat: "dmy" })).toBe("11/12/2026");
    expect(formatDate(instant, { timeZone: "Asia/Tokyo", dateFormat: "mdy" })).toBe("12/11/2026");
    expect(formatDate(instant, { timeZone: "Asia/Tokyo", dateFormat: "medium" })).toBe("Dec 11, 2026");
  });

  it("formats date and time together without losing the timezone day", () => {
    expect(formatDateTime(instant, { timeZone: "Asia/Tokyo", dateFormat: "iso" })).toBe("2026-12-11, 08:30");
  });

  it("shifts date keys across month and year boundaries", () => {
    expect(shiftDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDateKey("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("rejects invalid timezones and resolves system themes", () => {
    expect(isValidTimeZone("Asia/Tokyo")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
  });
});
