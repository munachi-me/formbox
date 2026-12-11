import { notFound } from "next/navigation";
import { ownedForm, safeId } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { queryResponses } from "@/lib/responses";
import { ResponsesManager } from "@/components/ResponsesManager";

export default async function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const user = await getCurrentUser();
  if (!user) notFound();
  const preferences = await getUserPreferences(user.id);
  const result = await queryResponses({ formId: id, page: 1, pageSize: 20, timeZone: preferences.timezone });
  return (
    <ResponsesManager
      form={form}
      timeZone={preferences.timezone}
      dateFormat={preferences.dateFormat}
      initial={result.responses}
      initialTotal={result.total}
      initialPage={result.page}
      initialPages={result.pages}
      initialStats={result.stats}
    />
  );
}

export const metadata = { title: "Responses" };
