"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { collectionProducts, collections } from "@/db/schema";
import { slugify } from "@/lib/utils";
import { assertAdminSession } from "./session";
import { pgFriendlyError, revalidateStore, zodMessage } from "./shared";
import { COLLECTION_TYPES, type ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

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

  try {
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
      const updated = await db
        .update(collections)
        .set(values)
        .where(eq(collections.id, d.id))
        .returning({ id: collections.id });
      if (!updated.length) return { error: "Collection not found." };
    } else {
      const [row] = await db.insert(collections).values(values).returning({ id: collections.id });
      collectionId = row.id;
    }

    // Manual collections: sync the ordered product list.
    await db.delete(collectionProducts).where(eq(collectionProducts.collectionId, collectionId));
    if (d.type === "manual" && d.productIds.length) {
      await db
        .insert(collectionProducts)
        .values(d.productIds.map((productId, i) => ({ collectionId, productId, sortOrder: i })))
        .onConflictDoNothing();
    }
  } catch (e) {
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
