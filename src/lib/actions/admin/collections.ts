"use server";

import { z } from "zod";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { collectionProducts, collections, products } from "@/db/schema";
import { slugify } from "@/lib/utils";
import { assertAdminSession } from "./session";
import { pgFriendlyError, revalidateStore, zodMessage } from "./shared";
import { COLLECTION_TYPES, type ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

/** Transaction handle type (drizzle node-postgres). */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Verify every picked product id still exists. Rejects BEFORE any mutation so
 * the admin learns a product was deleted instead of the list being wiped.
 */
async function validateProductIds(productIds: number[]): Promise<ActionState | null> {
  if (productIds.length === 0) return null;
  const found = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(inArray(products.id, productIds));
  const foundSet = new Set(found.map((f) => f.id));
  const missing = [...new Set(productIds.filter((id) => !foundSet.has(id)))];
  if (missing.length) {
    return {
      error:
        missing.length === 1
          ? `A picked product (id ${missing[0]}) no longer exists. Refresh the page and re-pick products for this collection.`
          : `${missing.length} of the picked products no longer exist. Refresh the page and re-pick products for this collection.`,
    };
  }
  return null;
}

/** Sync the ordered manual product list inside the caller's transaction. */
async function syncCollectionProducts(
  tx: Tx,
  collectionId: number,
  type: string,
  productIds: number[]
) {
  await tx.delete(collectionProducts).where(eq(collectionProducts.collectionId, collectionId));
  if (type === "manual" && productIds.length) {
    await tx
      .insert(collectionProducts)
      .values(productIds.map((productId, i) => ({ collectionId, productId, sortOrder: i })))
      .onConflictDoNothing();
  }
}

const collectionSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(2, "Collection title must be at least 2 characters.").max(160),
  slug: z.string().trim().min(1, "Slug is required.").max(180),
  description: z.string().trim().max(4000).nullable(),
  image: z.string().trim().nullable(),
  type: z.enum(COLLECTION_TYPES, { error: "Choose a valid collection type." }),
  categoryId: z.number().int().positive("Choose a valid category.").nullable(),
  limitCount: z.number().int("Limit must be a whole number.").min(1, "Limit must be at least 1.").max(48),
  sortOrder: z.number().int("Sort order must be a whole number."),
  isActive: z.boolean(),
  productIds: z.array(z.number().int().positive()).max(200),
});

export async function saveCollection(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = collectionSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;

  if (d.type === "category" && !d.categoryId) {
    return { error: "Pick the category this collection pulls products from." };
  }

  const invalidProducts = await validateProductIds(d.type === "manual" ? d.productIds : []);
  if (invalidProducts) return invalidProducts;

  try {
    await db.transaction(async (tx) => {
      const values = {
        title: d.title,
        slug: slugify(d.slug),
        description: d.description || null,
        image: d.image || null,
        type: d.type,
        categoryId: d.type === "category" ? d.categoryId : null,
        limitCount: d.limitCount,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      };

      let collectionId = d.id ?? 0;
      if (d.id != null) {
        const updated = await tx
          .update(collections)
          .set(values)
          .where(eq(collections.id, d.id))
          .returning({ id: collections.id });
        if (!updated.length) throw new Error("NOT_FOUND");
        collectionId = updated[0].id;
      } else {
        const [row] = await tx.insert(collections).values(values).returning({ id: collections.id });
        collectionId = row.id;
      }

      // Manual collections: sync the ordered product list.
      await syncCollectionProducts(tx, collectionId, d.type, d.productIds);
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") return { error: "Collection not found." };
    return { error: pgFriendlyError(e, "collection") ?? "Could not save the collection." };
  }

  revalidateStore();
  return { success: d.id != null ? "Collection updated." : "Collection created." };
}

export async function deleteCollection(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(collections).where(eq(collections.id, id));
  revalidateStore();
  return { success: "Collection deleted." };
}

export async function toggleCollectionActive(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(collections).set({ isActive: next }).where(eq(collections.id, id));
  revalidateStore();
  return {};
}
