import { notFound } from "next/navigation";
import { eq, asc, count } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db/client";
import { forms, questions, responses } from "@/db/schema";
import { usageFor } from "@/lib/usage";
import { FormRenderer } from "@/components/FormRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [form] = await db
    .select({ title: forms.title, description: forms.description })
    .from(forms)
    .where(eq(forms.slug, slug))
    .limit(1);
  if (!form) return { title: "Form not found" };
  return {
    title: { absolute: `${form.title} · FormBox` },
    description: form.description || `Respond to ${form.title} on FormBox.`,
  };
}

export default async function PublicForm({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [form] = await db.select().from(forms).where(eq(forms.slug, slug)).limit(1);
  if (!form || form.status !== "published") notFound();
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.formId, form.id))
    .orderBy(asc(questions.position));
  const [c] = await db.select({ n: count() }).from(responses).where(eq(responses.formId, form.id));
  const account = await usageFor(form.ownerId);
  const blocked =
    account.usage.monthlyResponses >= account.limits.monthlyResponses ||
    account.usage.storedResponses >= account.limits.storedResponses;

  return (
    <FormRenderer
      unavailable={blocked}
      form={{
        title: form.title,
        description: form.description,
        slug: form.slug,
        status: form.status,
        settings: form.settings,
      }}
      questions={qs.map((q) => ({
        id: q.id,
        type: q.type,
        title: q.title,
        description: q.description,
        required: q.required,
        options: q.options,
        settings: q.settings,
      }))}
      coverUrl={form.coverKey ? `/api/public/${form.slug}/cover` : undefined}
      initialCount={Number(c?.n ?? 0)}
    />
  );
}
