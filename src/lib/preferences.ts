import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { userPreferences } from "@/db/schema";
import { defaultPreferences, type UserPreferenceValues } from "./preferences-shared";

export async function getUserPreferences(userId: string): Promise<UserPreferenceValues> {
  const [stored] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);
  if (!stored) return defaultPreferences;
  return {
    theme: stored.theme,
    timezone: stored.timezone,
    dateFormat: stored.dateFormat,
    defaultFormSort: stored.defaultFormSort,
    defaultFormsView: stored.defaultFormsView,
    notifyResponses: stored.notifyResponses,
    notifyUsage: stored.notifyUsage,
    notifySecurity: stored.notifySecurity,
  };
}
