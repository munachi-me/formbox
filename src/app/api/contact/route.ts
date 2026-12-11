import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { contactSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  try {
    const data = contactSchema.parse(await req.json());
    // Honeypot: return a normal success response without writing a message.
    if (data.website) return NextResponse.json({ ok: true });

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipHash = createHash("sha256")
      .update(`${ip}:contact:${process.env.AUTH_SECRET ?? "local"}`)
      .digest("hex");
    const since = new Date(Date.now() - 15 * 60_000);
    const [recent] = await db
      .select({ n: count() })
      .from(contactMessages)
      .where(and(eq(contactMessages.ipHash, ipHash), gte(contactMessages.createdAt, since)));
    if (Number(recent?.n ?? 0) >= 3) {
      return fail("Too many messages from this connection. Please try again later.", 429);
    }

    const [message] = await db
      .insert(contactMessages)
      .values({
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        ipHash,
      })
      .returning();
    await audit("contact.received", "respondent", null, "contact_message", message.id, {
      subject: message.subject,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
