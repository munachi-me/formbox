import { TemplateLibrary } from "@/components/TemplateLibrary";
import { getPublicTemplates } from "@/lib/template-library";

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, templates] = await Promise.all([searchParams, getPublicTemplates()]);
  return <TemplateLibrary templates={templates} initialSearch={q ?? ""} />;
}

export const metadata = { title: "Templates" };
