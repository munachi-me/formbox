import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { userSessions, users, type User } from "@/db/schema";
import { getEnv } from "./env";

export const SESSION_COOKIE = "formbox_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

type SessionClaims = { sub: string; sid?: string; ver?: number };

function secretKey(): Uint8Array {
  if (process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET must be configured in production");
  }
  const secret =
    getEnv().AUTH_SECRET ??
    "dev-only-insecure-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function requestMetadata(request?: Request) {
  const ip =
    request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request?.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request?.headers.get("user-agent")?.slice(0, 500) || null;
  const ipHash = createHash("sha256")
    .update(`${ip}:${process.env.AUTH_SECRET ?? "local"}`)
    .digest("hex");
  return { userAgent, ipHash };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(
  userId: string,
  sessionVersion = 0,
  request?: Request
): Promise<{ sessionId: string; expiresAt: Date }> {
  const sessionId = randomUUID();
  const token = await new SignJWT({ sub: userId, sid: sessionId, ver: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  await db.insert(userSessions).values({
    id: sessionId,
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
    lastActiveAt: new Date(),
    ...requestMetadata(request),
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return { sessionId, expiresAt };
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const claims = await verifySessionToken(token);
    if (claims?.sid) {
      try {
        await db
          .delete(userSessions)
          .where(and(eq(userSessions.id, claims.sid), eq(userSessions.userId, claims.sub)));
      } catch {
        // The browser cookie must still be cleared if the database is down.
      }
    }
  }
  store.delete(SESSION_COOKIE);
}

async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      sid: typeof payload.sid === "string" ? payload.sid : undefined,
      ver: typeof payload.ver === "number" ? payload.ver : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifySessionToken(token);
  return claims?.sub ?? null;
}

export interface SessionAccess {
  user: User;
  sessionId: string | null;
}

/** Server-side session validation. Returns the user and tracked session, or null. */
export async function getSessionAccess(): Promise<SessionAccess | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifySessionToken(token);
  if (!claims) return null;

  if (claims.sid) {
    const [row] = await db
      .select({
        user: users,
        sessionId: userSessions.id,
        lastActiveAt: userSessions.lastActiveAt,
      })
      .from(userSessions)
      .innerJoin(users, eq(users.id, userSessions.userId))
      .where(
        and(
          eq(userSessions.id, claims.sid),
          eq(userSessions.userId, claims.sub),
          eq(userSessions.tokenHash, hashSessionToken(token)),
          gt(userSessions.expiresAt, new Date())
        )
      )
      .limit(1);
    if (!row) return null;
    if (row.user.suspendedAt) return null;
    if (row.user.sessionVersion !== (claims.ver ?? 0)) return null;

    if (Date.now() - row.lastActiveAt.getTime() > 5 * 60 * 1000) {
      await db
        .update(userSessions)
        .set({ lastActiveAt: new Date() })
        .where(eq(userSessions.id, row.sessionId));
    }
    return { user: row.user, sessionId: row.sessionId };
  }

  // Tokens issued before session tracking remain valid until the next
  // password change increments session_version.
  const [user] = await db.select().from(users).where(eq(users.id, claims.sub)).limit(1);
  if (!user || user.suspendedAt) return null;
  if (user.sessionVersion !== (claims.ver ?? 0)) return null;
  return { user, sessionId: null };
}

export async function getCurrentUser(): Promise<User | null> {
  const access = await getSessionAccess();
  return access?.user ?? null;
}

/** For API routes: throws nothing, returns user or null. */
export async function requireUser(): Promise<User | null> {
  return getCurrentUser();
}

export async function listUserSessions(userId: string) {
  return db
    .select({
      id: userSessions.id,
      createdAt: userSessions.createdAt,
      lastActiveAt: userSessions.lastActiveAt,
      expiresAt: userSessions.expiresAt,
      userAgent: userSessions.userAgent,
      ipHash: userSessions.ipHash,
    })
    .from(userSessions)
    .where(and(eq(userSessions.userId, userId), gt(userSessions.expiresAt, new Date())))
    .orderBy(desc(userSessions.lastActiveAt));
}

export async function revokeUserSession(userId: string, sessionId: string) {
  const deleted = await db
    .delete(userSessions)
    .where(and(eq(userSessions.userId, userId), eq(userSessions.id, sessionId)))
    .returning();
  return deleted.length > 0;
}

export async function revokeOtherUserSessions(userId: string, currentSessionId: string) {
  const deleted = await db
    .delete(userSessions)
    .where(and(eq(userSessions.userId, userId), ne(userSessions.id, currentSessionId)))
    .returning();
  return deleted.length;
}

export async function deleteUserSessions(userId: string) {
  await db.delete(userSessions).where(eq(userSessions.userId, userId));
}
