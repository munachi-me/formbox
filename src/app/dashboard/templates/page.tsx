import { db } from "@/db/client";
import { managedTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { TemplateLibrary } from "@/components/TemplateLibrary";
export default async function TemplatesPage(){const custom=await db.select().from(managedTemplates).where(eq(managedTemplates.status,"published"));return <TemplateLibrary custom={custom.map(t=>({id:t.id,name:t.title,description:t.description,category:t.category,icon:"Files",questions:t.questions}))}/> }
