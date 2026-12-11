import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { db } from "@/db/client";
import { responses, answers } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { ResponsesManager } from "@/components/ResponsesManager";

export default async function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const user = await getCurrentUser();
  if (!user) notFound();
  const preferences = await getUserPreferences(user.id);
  const rs = await db.select().from(responses).where(eq(responses.formId, id)).orderBy(desc(responses.submittedAt));
  const as = await db.select().from(answers);
  return <ResponsesManager form={form} timeZone={preferences.timezone} dateFormat={preferences.dateFormat} initial={rs.map(r => ({ ...r, answers: as.filter(a => a.responseId === r.id) }))} />;
}

export const metadata = { title: "Responses" };
