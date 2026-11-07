/**
 * Server-side reference data loaders shared by admin product form pages.
 * Plain server module (not actions).
 */
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, colors } from "@/db/schema";

export async function getProductFormRefs() {
  const [cats, brandRows, colorRows] = await Promise.all([
    db
      .select({ id: categories.id, name: categories.name, parentId: categories.parentId })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({ id: brands.id, name: brands.name })
      .from(brands)
      .orderBy(asc(brands.sortOrder), asc(brands.name)),
    db
      .select({ id: colors.id, name: colors.name, hex: colors.hex })
      .from(colors)
      .orderBy(asc(colors.sortOrder)),
  ]);

  const nameById = new Map(cats.map((c) => [c.id, c.name]));

  return {
    categories: cats.map((c) => ({
      id: c.id,
      name: c.name,
      parentName: c.parentId ? (nameById.get(c.parentId) ?? null) : null,
    })),
    brands: brandRows,
    colors: colorRows,
  };
}
