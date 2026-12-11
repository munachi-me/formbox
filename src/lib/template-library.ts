import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { managedTemplates } from "@/db/schema";
import type { PlanFeatures } from "@/db/schema";
import type { FormTemplate, TemplateCategory } from "./templates";
import { slugify } from "./utils";

export function mapManagedTemplate(row: typeof managedTemplates.$inferSelect): FormTemplate {
  return {
    id: row.id,
    slug: row.slug ?? row.id,
    name: row.title,
    category: row.category as TemplateCategory,
    description: row.description,
    intendedUse: row.intendedUse,
    icon: row.icon,
    featured: row.featured,
    addedAt: row.createdAt.toISOString(),
    useCount: row.useCount,
    questions: row.questions,
    settings: row.settings ?? {},
    requiredFeature: (row.requiredFeature as keyof PlanFeatures | null) ?? undefined,
    source: "managed",
  };
}

export async function getPublicTemplates(): Promise<FormTemplate[]> {
  const rows = await db
    .select()
    .from(managedTemplates)
    .where(eq(managedTemplates.status, "published"))
    .orderBy(desc(managedTemplates.featured), desc(managedTemplates.useCount), desc(managedTemplates.createdAt));
  return rows.filter((row) => row.slug).map(mapManagedTemplate);
}

export async function getPublicTemplateBySlug(slug: string): Promise<FormTemplate | null> {
  const [row] = await db
    .select()
    .from(managedTemplates)
    .where(and(eq(managedTemplates.slug, slug), eq(managedTemplates.status, "published")))
    .limit(1);
  return row ? mapManagedTemplate(row) : null;
}

export async function getPublicTemplateByIdOrSlug(idOrSlug: string): Promise<FormTemplate | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
  const [row] = await db
    .select()
    .from(managedTemplates)
    .where(
      and(
        eq(managedTemplates.status, "published"),
        isUuid ? eq(managedTemplates.id, idOrSlug) : eq(managedTemplates.slug, idOrSlug)
      )
    )
    .limit(1);
  return row ? mapManagedTemplate(row) : null;
}

export async function getRelatedTemplates(
  category: string,
  slug: string,
  limit = 3
): Promise<FormTemplate[]> {
  const rows = await db
    .select()
    .from(managedTemplates)
    .where(
      and(
        eq(managedTemplates.status, "published"),
        eq(managedTemplates.category, category),
        ne(managedTemplates.slug, slug)
      )
    )
    .orderBy(desc(managedTemplates.featured), desc(managedTemplates.useCount))
    .limit(limit);
  return rows.filter((row) => row.slug).map(mapManagedTemplate);
}

export async function uniqueTemplateSlug(title: string): Promise<string> {
  const base = slugify(title) || "template";
  let candidate = base;
  let suffix = 2;
  while (true) {
    const [existing] = await db
      .select({ id: managedTemplates.id })
      .from(managedTemplates)
      .where(eq(managedTemplates.slug, candidate))
      .limit(1);
    if (!existing) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}
