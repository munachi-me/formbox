import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ownedForm, safeId } from "@/lib/api";
import { EmbedManager } from "@/components/EmbedManager";

export default async function EmbedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!safeId(id)) notFound();
  const form = await ownedForm(id);
  if (!form) notFound();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:12000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return <EmbedManager form={form} origin={`${protocol}://${host}`} />;
}

export const metadata = { title: "Embed" };
