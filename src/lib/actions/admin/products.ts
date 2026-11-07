"use server";

import { z } from "zod";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { colors, productColors, productVariants, products } from "@/db/schema";
import { slugify } from "@/lib/utils";
import { assertAdminSession } from "./session";
import { pgFriendlyError, revalidateStore, zodMessage } from "./shared";
import { GENDERS, type ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

/** Transaction handle type (drizzle node-postgres). */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const variantSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Variant name is required."),
  colorId: z.number().int().positive().nullable(),
  size: z.string().trim().max(40, "Variant size is too long.").nullable(),
  sku: z.string().trim().max(80, "Variant SKU is too long.").nullable(),
  price: z
    .number()
    .int("Variant price must be a whole number of taka.")
    .positive("Variant price must be greater than zero.")
    .nullable(),
  stock: z.number().int("Variant stock must be a whole number.").min(0, "Variant stock cannot be negative."),
  image: z.string().trim().nullable(),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters.").max(255),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required.")
    .max(280)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers and dashes."),
  sku: z.string().trim().min(1, "SKU is required.").max(60, "SKU is too long."),
  description: z.string().nullable(),
  categoryId: z.number().int().positive("Choose a valid category.").nullable(),
  brandId: z.number().int().positive("Choose a valid brand.").nullable(),
  gender: z.enum(GENDERS, { error: "Choose a valid audience." }),
  price: z.number().int("Price must be a whole number of taka.").positive("Price must be greater than zero."),
  comparePrice: z
    .number()
    .int("Compare price must be a whole number of taka.")
    .positive("Compare price must be greater than zero.")
    .nullable(),
  stock: z.number().int("Stock must be a whole number.").min(0, "Stock cannot be negative."),
  images: z.array(z.string().trim().min(1)).max(12, "A product can have at most 12 images."),
  specs: z
    .array(z.object({ label: z.string().trim().min(1, "Spec label is required."), value: z.string() }))
    .max(30),
  tags: z.array(z.string().trim().min(1)).max(20),
  colorIds: z.array(z.number().int().positive()).max(20),
  variants: z.array(variantSchema).max(30),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
  seoTitle: z.string().trim().max(255).nullable(),
  seoDescription: z.string().trim().nullable(),
});

/**
 * Verify that every submitted color id (product-level and per-variant) still
 * exists. Rejects with a friendly error BEFORE anything is mutated so the
 * admin learns a color was removed instead of silently losing data.
 */
async function validateColorIds(colorIds: number[]): Promise<ActionState | null> {
  if (colorIds.length === 0) return null;
  const found = await db.select({ id: colors.id }).from(colors).where(inArray(colors.id, colorIds));
  const foundSet = new Set(found.map((f) => f.id));
  const missing = [...new Set(colorIds.filter((id) => !foundSet.has(id)))];
  if (missing.length) {
    return {
      error:
        missing.length === 1
          ? `The selected color (id ${missing[0]}) no longer exists. Refresh the page and pick colors again.`
          : `${missing.length} of the selected colors no longer exist. Refresh the page and pick colors again.`,
    };
  }
  return null;
}

/** Sync colors + variants inside the caller's transaction. */
async function syncRelations(
  tx: Tx,
  productId: number,
  colorIds: number[],
  variants: z.infer<typeof variantSchema>[]
) {
  // Colors: simple replace.
  await tx.delete(productColors).where(eq(productColors.productId, productId));
  if (colorIds.length) {
    await tx
      .insert(productColors)
      .values(colorIds.map((colorId) => ({ productId, colorId })))
      .onConflictDoNothing();
  }

  // Variants: keep rows that kept their id, update them, insert new ones.
  const keptIds = variants.map((v) => v.id).filter((id): id is number => id != null);
  if (keptIds.length) {
    await tx
      .delete(productVariants)
      .where(and(eq(productVariants.productId, productId), notInArray(productVariants.id, keptIds)));
  } else {
    await tx.delete(productVariants).where(eq(productVariants.productId, productId));
  }

  let order = 0;
  for (const v of variants) {
    const row = {
      productId,
      name: v.name,
      colorId: v.colorId,
      size: v.size || null,
      sku: v.sku || null,
      price: v.price,
      stock: v.stock,
      image: v.image || null,
      sortOrder: order++,
    };
    if (v.id != null) {
      const existing = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(and(eq(productVariants.id, v.id), eq(productVariants.productId, productId)))
        .limit(1);
      if (existing.length) {
        await tx.update(productVariants).set(row).where(eq(productVariants.id, v.id));
        continue;
      }
    }
    await tx.insert(productVariants).values(row);
  }
}

export async function createProduct(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const data = parsed.data;
  const slug = slugify(data.slug);

  const allColorIds = [
    ...data.colorIds,
    ...data.variants.map((v) => v.colorId).filter((id): id is number => id != null),
  ];
  const invalidColors = await validateColorIds(allColorIds);
  if (invalidColors) return invalidColors;

  try {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(products)
        .values({
          name: data.name,
          slug,
          sku: data.sku,
          description: data.description || null,
          categoryId: data.categoryId,
          brandId: data.brandId,
          gender: data.gender,
          price: data.price,
          comparePrice: data.comparePrice,
          images: data.images,
          specs: data.specs,
          tags: data.tags,
          stock: data.stock,
          isActive: data.isActive,
          isFeatured: data.isFeatured,
          isBestSeller: data.isBestSeller,
          seoTitle: data.seoTitle || null,
          seoDescription: data.seoDescription || null,
        })
        .returning({ id: products.id });
      await syncRelations(tx, row.id, data.colorIds, data.variants);
    });
  } catch (e) {
    return { error: pgFriendlyError(e, "product") ?? "Could not create the product. Please try again." };
  }

  revalidateStore();
  redirect(`/admin/products?created=${encodeURIComponent(data.sku)}`);
}

export async function updateProduct(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const withId = z.object({ id: z.number().int().positive() }).passthrough().safeParse(payload);
  if (!withId.success) return { error: "Missing product id." };
  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const data = parsed.data;
  const slug = slugify(data.slug);

  const allColorIds = [
    ...data.colorIds,
    ...data.variants.map((v) => v.colorId).filter((id): id is number => id != null),
  ];
  const invalidColors = await validateColorIds(allColorIds);
  if (invalidColors) return invalidColors;

  try {
    await db.transaction(async (tx) => {
      const updated = await tx
        .update(products)
        .set({
          name: data.name,
          slug,
          sku: data.sku,
          description: data.description || null,
          categoryId: data.categoryId,
          brandId: data.brandId,
          gender: data.gender,
          price: data.price,
          comparePrice: data.comparePrice,
          images: data.images,
          specs: data.specs,
          tags: data.tags,
          stock: data.stock,
          isActive: data.isActive,
          isFeatured: data.isFeatured,
          isBestSeller: data.isBestSeller,
          seoTitle: data.seoTitle || null,
          seoDescription: data.seoDescription || null,
          updatedAt: new Date(),
        })
        .where(eq(products.id, withId.data.id))
        .returning({ id: products.id });
      if (!updated.length) throw new Error("NOT_FOUND");
      await syncRelations(tx, withId.data.id, data.colorIds, data.variants);
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") return { error: "Product not found." };
    return { error: pgFriendlyError(e, "product") ?? "Could not save the product. Please try again." };
  }

  revalidateStore();
  redirect(`/admin/products?updated=${encodeURIComponent(data.sku)}`);
}

export async function deleteProduct(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  try {
    await db.delete(products).where(eq(products.id, id));
  } catch (e) {
    return { error: pgFriendlyError(e, "product") ?? "Could not delete this product." };
  }
  revalidateStore();
  return { success: "Product deleted." };
}

export async function toggleProductActive(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(products).set({ isActive: next }).where(eq(products.id, id));
  revalidateStore();
  return {};
}
