import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { userPreferences } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { errorResponse, fail, sameOrigin } from "@/lib/api";
import { getUserPreferences } from "@/lib/preferences";
import { preferencesPatchSchema } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const preferences = await getUserPreferences(user.id);
    return NextResponse.json({ preferences }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Unauthorized", 401);
  try {
    const patch = preferencesPatchSchema.parse(await req.json());
    const current = await getUserPreferences(user.id);
    const next = { ...current, ...patch };
    const [saved] = await db
      .insert(userPreferences)
      .values({ userId: user.id, ...next, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { ...next, updatedAt: new Date() },
      })
      .returning();
    await audit("creator.preferences_updated", "creator", user.id, "creator", user.id, {
      fields: Object.keys(patch).join(","),
    });
    return NextResponse.json(
      {
        preferences: {
          theme: saved.theme,
          timezone: saved.timezone,
          dateFormat: saved.dateFormat,
          defaultFormSort: saved.defaultFormSort,
          defaultFormsView: saved.defaultFormsView,
          notifyResponses: saved.notifyResponses,
          notifyUsage: saved.notifyUsage,
          notifySecurity: saved.notifySecurity,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
