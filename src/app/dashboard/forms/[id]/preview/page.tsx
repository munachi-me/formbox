import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { formPages, questions } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { FormRenderer } from "@/components/FormRenderer";
import { ArrowLeft } from "lucide-react";

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const [qs, pages] = await Promise.all([
    db.select().from(questions).where(eq(questions.formId, id)).orderBy(asc(questions.position)),
    db.select().from(formPages).where(eq(formPages.formId, id)).orderBy(asc(formPages.position)),
  ]);

  return (
    <div className="-mx-4 -my-6 sm:-mx-6 sm:-my-7 lg:-mx-8">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
        <Link
          href={`/dashboard/forms/${id}/builder`}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to builder
        </Link>
        <span className="text-[10.5px] text-faint">Preview · responses are not recorded</span>
      </div>
      <FormRenderer
        form={form}
        questions={qs}
        pages={pages.length ? pages : [{ id: "default", formId: form.id, title: "", description: "", position: 0, createdAt: form.createdAt, updatedAt: form.updatedAt }]}
        embedded
        coverUrl={form.coverKey ? `/api/forms/${form.id}/cover` : undefined}
        preview
      />
    </div>
  );
}

export const metadata = { title: "Preview" };
