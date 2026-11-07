"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";
import { slugify } from "@/lib/utils";
import { assertAdminSession } from "./session";
import { pgFriendlyError, revalidateStore, zodMessage } from "./shared";
import type { ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

/* ----------------------------- Categories ----------------------------- */

const categorySchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(120),
  slug: z.string().trim().min(1, "Slug is required.").max(140),
  parentId: z.number().int().positive("Choose a valid parent category.").nullable(),
  description: z.string().trim().max(2000).nullable(),
  image: z.string().trim().nullable(),
  sortOrder: z.number().int("Sort order must be a whole number."),
  isActive: z.boolean(),
});

export async function saveCategory(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;
  const slug = slugify(d.slug);

  // A category cannot be its own parent.
  if (d.id != null && d.parentId === d.id) {
    return { error: "A category cannot be nested under itself." };
  }

  try {
    const values = {
      name: d.name,
      slug,
      parentId: d.parentId,
      description: d.description || null,
      image: d.image || null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };
    if (d.id != null) {
      const updated = await db
        .update(categories)
        .set(values)
        .where(eq(categories.id, d.id))
        .returning({ id: categories.id });
      if (!updated.length) return { error: "Category not found." };
    } else {
      await db.insert(categories).values(values);
    }
  } catch (e) {
    return { error: pgFriendlyError(e, "category") ?? "Could not save the category." };
  }

  revalidateStore();
  return { success: d.id != null ? "Category updated." : "Category created." };
}

export async function deleteCategory(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;

  const childCount = await db.$count(categories, eq(categories.parentId, id));
  if (childCount > 0) {
    return { error: "This category has subcategories. Delete or move them first." };
  }
  const productCount = await db.$count(products, eq(products.categoryId, id));
  if (productCount > 0) {
    return {
      error: `${productCount} product${productCount === 1 ? "" : "s"} still use this category. Reassign them first.`,
    };
  }

  await db.delete(categories).where(eq(categories.id, id));
  revalidateStore();
  return { success: "Category deleted." };
}

export async function toggleCategoryActive(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(categories).set({ isActive: next }).where(eq(categories.id, id));
  revalidateStore();
  return {};
}

/* ------------------------------- Brands ------------------------------- */

const brandSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, "Brand name must be at least 2 characters.").max(120),
  slug: z.string().trim().min(1, "Slug is required.").max(140),
  description: z.string().trim().max(2000).nullable(),
  logo: z.string().trim().nullable(),
  sortOrder: z.number().int("Sort order must be a whole number."),
  isActive: z.boolean(),
});

export async function saveBrand(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = brandSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;

  try {
    const values = {
      name: d.name,
      slug: slugify(d.slug),
      description: d.description || null,
      logo: d.logo || null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };
    if (d.id != null) {
      const updated = await db
        .update(brands)
        .set(values)
        .where(eq(brands.id, d.id))
        .returning({ id: brands.id });
      if (!updated.length) return { error: "Brand not found." };
    } else {
      await db.insert(brands).values(values);
    }
  } catch (e) {
    return { error: pgFriendlyError(e, "brand") ?? "Could not save the brand." };
  }

  revalidateStore();
  return { success: d.id != null ? "Brand updated." : "Brand created." };
}

export async function deleteBrand(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const productCount = await db.$count(products, eq(products.brandId, id));
  if (productCount > 0) {
    return {
      error: `${productCount} product${productCount === 1 ? "" : "s"} still reference this brand. Reassign them first.`,
    };
  }
  await db.delete(brands).where(eq(brands.id, id));
  revalidateStore();
  return { success: "Brand deleted." };
}

export async function toggleBrandActive(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(brands).set({ isActive: next }).where(eq(brands.id, id));
  revalidateStore();
  return {};
}
