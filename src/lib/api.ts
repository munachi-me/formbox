import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser } from "./auth";
import { db } from "@/db/client";
import { forms } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export function fail(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
export function errorResponse(e: unknown) {
  if (e instanceof ZodError) return fail(e.issues[0]?.message ?? "Invalid input", 400);
  const code = typeof e === "object" && e !== null && "code" in e ? String(e.code) : "";
  if (["42P01", "42703"].includes(code)) {
    // A missing table/column is a deployment problem, not a respondent input error.
    // Avoid dumping SQL, parameters or credentials into server logs.
    console.error("Database schema is behind application code. Apply and verify migrations 0001–0007 against the runtime database.");
    return fail("FormBox is temporarily unavailable while its database is being updated. Please try again later.", 503);
  }
  console.error("API error", e);
  return fail("Something went wrong. Please try again.", 500);
}
export async function ownedForm(id: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const [form] = await db.select().from(forms).where(and(eq(forms.id, id), eq(forms.ownerId, user.id))).limit(1);
  return form ?? null;
}
export function safeId(id: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id); }
export function sameOrigin(req: Request) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = new URL(origin).host;
    return host === new URL(req.url).host || host === req.headers.get("x-forwarded-host") || host === req.headers.get("host");
  } catch {
    return false;
  }
}
