import { eq,desc } from "drizzle-orm";
import { db } from "@/db/client";
import { forms,responses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { UsagePanel } from "@/components/UsagePanel";
import { FormsManager } from "@/components/FormsManager";
export default async function FormsPage(){const user=(await getCurrentUser())!;const fs=await db.select().from(forms).where(eq(forms.ownerId,user.id)).orderBy(desc(forms.updatedAt));const rs=await db.select({formId:responses.formId}).from(responses);return <div className="space-y-5"><UsagePanel userId={user.id}/><FormsManager initial={fs.map(f=>({...f,responseCount:rs.filter(r=>r.formId===f.id).length}))}/></div>}
