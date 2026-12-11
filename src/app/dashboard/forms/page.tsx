import { eq,desc } from "drizzle-orm";
import { db } from "@/db/client";
import { forms,responses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { FormsManager } from "@/components/FormsManager";
export default async function FormsPage(){const user=(await getCurrentUser())!;const fs=await db.select().from(forms).where(eq(forms.ownerId,user.id)).orderBy(desc(forms.updatedAt));const rs=await db.select({formId:responses.formId}).from(responses);return <FormsManager initial={fs.map(f=>({...f,responseCount:rs.filter(r=>r.formId===f.id).length}))}/>}

export const metadata = { title: "Forms" };
