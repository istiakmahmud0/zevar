import type { Metadata } from "next";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  CategoriesManager,
  type BrandRow,
  type CategoryRow,
} from "@/components/admin/categories-manager";

export const metadata: Metadata = { title: "Categories & brands" };

export default async function AdminCategoriesPage() {
  await requireAdminPage();

  const [catRows, brandRows, productCounts, brandCounts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select().from(brands).orderBy(asc(brands.sortOrder), asc(brands.name)),
    db
      .select({ categoryId: products.categoryId, count: sql<number>`count(*)::int` })
      .from(products)
      .groupBy(products.categoryId),
    db
      .select({ brandId: products.brandId, count: sql<number>`count(*)::int` })
      .from(products)
      .groupBy(products.brandId),
  ]);

  const countByCategory = new Map(
    productCounts.filter((r) => r.categoryId != null).map((r) => [r.categoryId as number, r.count])
  );
  const countByBrand = new Map(
    brandCounts.filter((r) => r.brandId != null).map((r) => [r.brandId as number, r.count])
  );

  const categoryRows: CategoryRow[] = catRows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parentId,
    description: c.description,
    image: c.image,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    productCount: countByCategory.get(c.id) ?? 0,
    childCount: catRows.filter((x) => x.parentId === c.id).length,
  }));

  const brandList: BrandRow[] = brandRows.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    description: b.description,
    logo: b.logo,
    sortOrder: b.sortOrder,
    isActive: b.isActive,
    productCount: countByBrand.get(b.id) ?? 0,
  }));

  return (
    <div>
      <AdminPageHeader
        title="Categories & Brands"
        subtitle="Structure your catalog — top categories, subcategories and product brands"
      />
      <CategoriesManager categories={categoryRows} brands={brandList} />
    </div>
  );
}
