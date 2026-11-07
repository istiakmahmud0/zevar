import type { Metadata } from "next";
import { asc, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, collectionProducts, collections, products } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import type { CollectionType } from "@/lib/actions/admin/types";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  CollectionsManager,
  type CollectionRow,
  type PickerProduct,
} from "@/components/admin/collections-manager";

export const metadata: Metadata = { title: "Collections" };

export default async function AdminCollectionsPage() {
  await requireAdminPage();

  const [rows, productCounts, manualProducts, catRows] = await Promise.all([
    db.select().from(collections).orderBy(asc(collections.sortOrder), asc(collections.title)),
    db
      .select({ collectionId: collectionProducts.collectionId, count: sql<number>`count(*)::int` })
      .from(collectionProducts)
      .groupBy(collectionProducts.collectionId),
    db
      .select({ id: products.id, name: products.name, sku: products.sku, images: products.images })
      .from(products)
      .orderBy(desc(products.createdAt))
      .limit(500),
    db
      .select({ id: categories.id, name: categories.name, parentId: categories.parentId })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);

  // Ordered manual product lists per collection.
  const manualLists = await db
    .select({
      collectionId: collectionProducts.collectionId,
      productId: collectionProducts.productId,
      sortOrder: collectionProducts.sortOrder,
    })
    .from(collectionProducts)
    .orderBy(asc(collectionProducts.sortOrder));

  const counts = new Map(productCounts.map((r) => [r.collectionId, r.count]));
  const nameById = new Map(catRows.map((c) => [c.id, c.name]));

  const collectionRows: CollectionRow[] = rows.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    description: c.description,
    type: c.type as CollectionType,
    categoryId: c.categoryId,
    limitCount: c.limitCount,
    image: c.image,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    productCount: counts.get(c.id) ?? 0,
    productIds: manualLists.filter((m) => m.collectionId === c.id).map((m) => m.productId),
  }));

  const pickerProducts: PickerProduct[] = manualProducts.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    image: p.images?.[0] ?? null,
  }));

  const categoryOptions = catRows.map((c) => ({
    id: c.id,
    name: c.name,
    parentName: c.parentId ? (nameById.get(c.parentId) ?? null) : null,
  }));

  return (
    <div>
      <AdminPageHeader
        title="Collections"
        subtitle="Curated groups of products shown on the homepage and collection pages"
      />
      <CollectionsManager
        collections={collectionRows}
        products={pickerProducts}
        categories={categoryOptions}
      />
    </div>
  );
}
