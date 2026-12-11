import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { getPublicTemplateBySlug } from "@/lib/template-library";

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const [{ template: templateSlug }, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user) redirect("/dashboard");
  const template = templateSlug ? await getPublicTemplateBySlug(templateSlug) : null;
  return (
    <Suspense>
      <AuthForm mode="register" template={template} />
    </Suspense>
  );
}

export const metadata = { title: "Create account" };
