import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { questions } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { FormRenderer } from "@/components/FormRenderer";
import { ArrowLeft } from "lucide-react";
export default async function Preview({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!safeId(id))notFound();const form=await ownedForm(id);if(!form)notFound();const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));return <div><Link href={`/dashboard/forms/${id}/builder`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4"/> Back to builder</Link><FormRenderer form={form} questions={qs} coverUrl={form.coverKey?`/api/forms/${form.id}/cover`:undefined} preview/></div>}
