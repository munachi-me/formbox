import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { formPages, questions } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { integrationsConfigured } from "@/lib/env";
import { storageHealth } from "@/lib/storage";
import { usageFor } from "@/lib/usage";
import { Builder } from "@/components/Builder";

export default async function BuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const [qs, pages] = await Promise.all([
    db.select().from(questions).where(eq(questions.formId, id)).orderBy(asc(questions.position)),
    db.select().from(formPages).where(eq(formPages.formId, id)).orderBy(asc(formPages.position)),
  ]);
  const configured = integrationsConfigured();
  const storageReady = configured.objectStorage ? await storageHealth().then(() => true, () => false) : false;
  const account = await usageFor(form.ownerId);
  return (
    <Builder
      questionLimit={account.limits.questions}
      initialForm={form}
      initialQuestions={qs}
      initialPages={pages.length ? pages : [{ id: "default", formId: form.id, title: "", description: "", position: 0, createdAt: form.createdAt, updatedAt: form.updatedAt }]}
      storageAvailable={storageReady}
    />
  );
}

export const metadata = { title: "Builder" };
