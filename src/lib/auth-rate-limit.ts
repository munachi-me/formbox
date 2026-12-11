import { createHash } from "node:crypto";
import { and, count, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { authAttempts, type AuthAttemptAction } from "@/db/schema";

const WINDOWS: Record<AuthAttemptAction, { windowMs: number; ip: number; email?: number }> = {
  login: { windowMs: 15 * 60_000, ip: 10, email: 5 },
  register: { windowMs: 60 * 60_000, ip: 8 },
};

export function requestIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function hashRequestIp(ip: string) {
  return createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? "local"}`).digest("hex");
}

export function hashAuthEmail(email: string) {
  return createHash("sha256").update(`${email.toLowerCase()}:${process.env.AUTH_SECRET ?? "local"}`).digest("hex");
}

export interface AuthLimitResult {
  limited: boolean;
  retryAfter: number;
  reason?: "ip" | "email";
}

export async function checkAuthRateLimit(
  action: AuthAttemptAction,
  ipHash: string,
  emailHash?: string
): Promise<AuthLimitResult> {
  const rule = WINDOWS[action];
  const since = new Date(Date.now() - rule.windowMs);
  const [ipRow] = await db
    .select({ n: count(), oldest: sql<string | null>`min(${authAttempts.createdAt})::text` })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.action, action),
        eq(authAttempts.ipHash, ipHash),
        ...(action === "login" ? [eq(authAttempts.succeeded, false)] : []),
        gte(authAttempts.createdAt, since)
      )
    );
  if (Number(ipRow?.n ?? 0) >= rule.ip) {
    return { limited: true, retryAfter: retryAfter(ipRow?.oldest, rule.windowMs), reason: "ip" };
  }
  if (action === "login" && emailHash && rule.email) {
    const [emailRow] = await db
      .select({ n: count(), oldest: sql<string | null>`min(${authAttempts.createdAt})::text` })
      .from(authAttempts)
      .where(
        and(
          eq(authAttempts.action, action),
          eq(authAttempts.emailHash, emailHash),
          eq(authAttempts.succeeded, false),
          gte(authAttempts.createdAt, since)
        )
      );
    if (Number(emailRow?.n ?? 0) >= rule.email) {
      return { limited: true, retryAfter: retryAfter(emailRow?.oldest, rule.windowMs), reason: "email" };
    }
  }
  return { limited: false, retryAfter: 0 };
}

function retryAfter(oldest: string | null | undefined, windowMs: number) {
  const started = oldest ? new Date(oldest).getTime() : Date.now();
  return Math.max(30, Math.ceil((started + windowMs - Date.now()) / 1000));
}

export async function recordAuthAttempt(
  action: AuthAttemptAction,
  ipHash: string,
  emailHash: string | null,
  succeeded: boolean
) {
  await db.insert(authAttempts).values({ action, ipHash, emailHash, succeeded });
}
