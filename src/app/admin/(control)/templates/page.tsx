import { db } from "@/db/client";
import { managedTemplates } from "@/db/schema";
import { desc } from "drizzle-orm";
import { TemplateManager } from "@/components/admin/TemplateManager";
export default async function Page(){const templates=await db.select().from(managedTemplates).orderBy(desc(managedTemplates.createdAt));return <TemplateManager initial={templates}/>}

export const metadata = { title: "Templates" };
