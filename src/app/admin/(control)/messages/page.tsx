import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { ContactInbox } from "@/components/admin/ContactInbox";

export default async function AdminMessagesPage() {
  const messages = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
  return <ContactInbox initial={messages} />;
}

export const metadata = { title: "Messages" };
