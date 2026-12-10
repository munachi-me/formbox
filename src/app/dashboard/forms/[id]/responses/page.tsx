import { notFound } from "next/navigation";
import { eq,desc } from "drizzle-orm";
import { db } from "@/db/client";
import { responses,answers } from "@/db/schema";
import { ownedForm,safeId } from "@/lib/api";
import { UsagePanel } from "@/components/UsagePanel";
import { ResponsesManager } from "@/components/ResponsesManager";
export default async function ResponsesPage({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!safeId(id))notFound();const form=await ownedForm(id);if(!form)notFound();const rs=await db.select().from(responses).where(eq(responses.formId,id)).orderBy(desc(responses.submittedAt));const as=await db.select().from(answers);return <div className="space-y-5"><UsagePanel userId={form.ownerId}/><ResponsesManager form={form} initial={rs.map(r=>({...r,answers:as.filter(a=>a.responseId===r.id)}))}/></div>}
