import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getPublicTemplateBySlug } from "@/lib/template-library";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template: templateSlug } = await searchParams;
  const template = templateSlug ? await getPublicTemplateBySlug(templateSlug) : null;
  return (
    <Suspense>
      <AuthForm mode="login" template={template} />
    </Suspense>
  );
}

export const metadata = { title: "Log in" };
