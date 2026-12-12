import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { accountProfileSchema } from "@/lib/validation";

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const data = accountProfileSchema.parse(await req.json());
    const [updated] = await db
      .update(users)
      .set({ name: data.name, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();
    await audit("creator.profile_updated", "creator", user.id, "creator", user.id);
    return NextResponse.json(
      { user: { id: updated.id, name: updated.name, email: updated.email } },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
