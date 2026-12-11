import type { DateFormatPreference } from "./preferences-shared";

export function cn(...inputs: (string | false | null | undefined)[]): string {
  return inputs.filter(Boolean).join(" ");
}

function safeTimeZone(timeZone?: string): string {
  if (!timeZone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return timeZone;
  } catch {
    return "UTC";
  }
}

export function dateKeyInTimeZone(date: Date | string, timeZone?: string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function shiftDateKey(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function randomSlug(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface DateDisplayOptions {
  timeZone?: string;
  dateFormat?: DateFormatPreference;
}

function dateOptions(dateFormat: DateFormatPreference | undefined, locale: "en-US" | "en-GB"): { locale: string; options: Intl.DateTimeFormatOptions } {
  if (dateFormat === "dmy") {
    return { locale: "en-GB" as const, options: { day: "2-digit", month: "2-digit", year: "numeric" } };
  }
  if (dateFormat === "mdy") {
    return { locale: "en-US" as const, options: { day: "2-digit", month: "2-digit", year: "numeric" } };
  }
  if (dateFormat === "iso") {
    return { locale: "en-CA" as const, options: { year: "numeric", month: "2-digit", day: "2-digit" } };
  }
  return { locale, options: { year: "numeric", month: "short", day: "numeric" } };
}

export function formatDate(
  date: Date | string | null | undefined,
  display: DateDisplayOptions = {}
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const format = dateOptions(display.dateFormat, "en-US");
  return new Intl.DateTimeFormat(format.locale, {
    ...format.options,
    timeZone: safeTimeZone(display.timeZone),
  }).format(d);
}

export function formatDateTime(
  date: Date | string | null | undefined,
  display: DateDisplayOptions = {}
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const timeZone = safeTimeZone(display.timeZone);
  if (display.dateFormat === "iso") {
    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d);
    return `${dateKeyInTimeZone(d, timeZone)}, ${time}`;
  }
  const format = dateOptions(display.dateFormat, "en-US");
  return new Intl.DateTimeFormat(format.locale, {
    ...format.options,
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function timeAgo(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
