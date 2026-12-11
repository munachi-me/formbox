import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import { questions } from "@/db/schema";
import { ownedForm, safeId } from "@/lib/api";
import { integrationsConfigured } from "@/lib/env";
import { storageHealth } from "@/lib/storage";
import { usageFor } from "@/lib/usage";
import { Builder } from "@/components/Builder";
export default async function BuilderPage({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!safeId(id))notFound();const form=await ownedForm(id);if(!form)notFound();const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));const configured=integrationsConfigured();
 const storageReady=configured.objectStorage?await storageHealth().then(()=>true,()=>false):false;
 const account=await usageFor(form.ownerId);return <Builder questionLimit={account.limits.questions} initialForm={form} initialQuestions={qs} storageAvailable={storageReady}/>}

export const metadata = { title: "Builder" };
