import { notFound } from "next/navigation";
import { asc, count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db/client";
import { forms, formPages, questions, responses } from "@/db/schema";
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

export default async function PublicForm({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ embed?: string }> }) {
  const { slug } = await params;
  const { embed } = await searchParams;
  const [form] = await db.select().from(forms).where(eq(forms.slug, slug)).limit(1);
  if (!form || form.status !== "published") notFound();
  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.formId, form.id))
    .orderBy(asc(questions.position));
  const [c, pages] = await Promise.all([
    db.select({ n: count() }).from(responses).where(eq(responses.formId, form.id)),
    db.select().from(formPages).where(eq(formPages.formId, form.id)).orderBy(asc(formPages.position)),
  ]);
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
        page: q.page,
        conditional: q.conditional,
      }))}
      pages={pages.length ? pages : [{ id: "default", formId: form.id, title: "", description: "", position: 0, createdAt: form.createdAt, updatedAt: form.updatedAt }]}
      coverUrl={form.coverKey ? `/api/public/${form.slug}/cover` : undefined}
      initialCount={Number(c?.[0]?.n ?? 0)}
      embedded={embed === "1"}
    />
  );
}
