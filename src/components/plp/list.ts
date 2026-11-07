import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  brands,
  categories,
  collectionProducts,
  collections,
  colors,
  productColors,
  products,
} from "@/db/schema";
import { listProducts, type ProductFilters, type ProductListResult } from "@/lib/queries";

export interface LocalListFilters extends ProductFilters {
  brandSlug?: string | null;
}

async function categoryAndChildrenIds(slug: string): Promise<number[]> {
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  if (!cat) return [];
  const children = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.parentId, cat.id));
  return [cat.id, ...children.map((c) => c.id)];
}

function orderByClause(sort?: string) {
  switch (sort) {
    case "best-selling":
      return [desc(products.salesCount), desc(products.createdAt)];
    case "price-asc":
      return [asc(products.price)];
    case "price-desc":
      return [desc(products.price)];
    case "az":
      return [asc(products.name)];
    case "za":
      return [desc(products.name)];
    case "featured":
      return [desc(products.isFeatured), desc(products.createdAt)];
    case "newest":
    default:
      return [desc(products.createdAt)];
  }
}

/**
 * listProducts + brand facet.
 *
 * `lib/queries.ts` (not owned by this package) has no brand filter, so when a
 * brandSlug is supplied we re-run the same filter chain with an extra
 * `products.brandId` condition — keeping counts and pagination DB-side. When
 * no brand is requested we simply delegate to listProducts.
 */
export async function listProductsLocal(filters: LocalListFilters): Promise<ProductListResult> {
  const { brandSlug, ...base } = filters;
  if (!brandSlug) return listProducts(base);

  const page = Math.max(1, base.page ?? 1);
  const perPage = base.perPage ?? 24;

  const [brand] = await db
    .select({ id: brands.id })
    .from(brands)
    .where(eq(brands.slug, brandSlug))
    .limit(1);
  if (!brand) return { items: [], total: 0, page, perPage, totalPages: 0 };

  const conds: SQL[] = [
    eq(products.isActive, true) as SQL,
    eq(products.brandId, brand.id) as SQL,
  ];

  if (base.minPrice != null) conds.push(gte(products.price, base.minPrice) as SQL);
  if (base.maxPrice != null) conds.push(lte(products.price, base.maxPrice) as SQL);
  if (base.genders?.length) {
    conds.push(
      or(
        ...base.genders.map((g) => eq(products.gender, g as "men" | "women" | "girls" | "unisex"))
      ) as SQL
    );
  }
  if (base.availability === "in") conds.push(sql`${products.stock} > 0` as SQL);
  if (base.availability === "out") conds.push(sql`${products.stock} <= 0` as SQL);
  if (base.search) {
    const q = `%${base.search}%`;
    conds.push(
      or(
        ilike(products.name, q),
        ilike(products.sku, q),
        ilike(products.description, q),
        sql`${products.tags}::text ILIKE ${q}`
      ) as SQL
    );
  }

  if (base.categorySlug && base.categorySlug !== "all") {
    const ids = await categoryAndChildrenIds(base.categorySlug);
    conds.push(ids.length ? (inArray(products.categoryId, ids) as SQL) : (sql`false` as SQL));
  }

  if (base.colorSlugs?.length) {
    conds.push(
      sql`EXISTS (
        SELECT 1 FROM ${productColors}
        JOIN ${colors} ON ${colors.id} = ${productColors.colorId}
        WHERE ${productColors.productId} = ${products.id}
          AND ${colors.slug} IN (${sql.join(
            base.colorSlugs.map((s) => sql`${s}`),
            sql`, `
          )})
      )` as SQL
    );
  }

  if (base.collectionSlug && base.collectionSlug !== "all") {
    const [col] = await db
      .select()
      .from(collections)
      .where(eq(collections.slug, base.collectionSlug))
      .limit(1);
    if (!col) return { items: [], total: 0, page, perPage, totalPages: 0 };
    switch (col.type) {
      case "manual": {
        const rows = await db
          .select({ id: collectionProducts.productId })
          .from(collectionProducts)
          .where(eq(collectionProducts.collectionId, col.id));
        if (rows.length === 0) return { items: [], total: 0, page, perPage, totalPages: 0 };
        conds.push(inArray(products.id, rows.map((r) => r.id)) as SQL);
        break;
      }
      case "new":
        break; // newest first is the default sort
      case "bestseller":
        conds.push(eq(products.isBestSeller, true) as SQL);
        break;
      case "featured":
        conds.push(eq(products.isFeatured, true) as SQL);
        break;
      case "sale":
        conds.push(sql`${products.comparePrice} > ${products.price}` as SQL);
        break;
      case "category":
        if (col.categoryId) conds.push(eq(products.categoryId, col.categoryId) as SQL);
        break;
    }
  }

  const where = and(...conds);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(where);

  const rows = await db
    .select({
      product: products,
      category: { id: categories.id, name: categories.name, slug: categories.slug },
      brand: { id: brands.id, name: brands.name, slug: brands.slug },
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(where)
    .orderBy(...orderByClause(base.sort))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const total = countRow?.count ?? 0;
  return {
    items: rows.map((r) => ({ ...r.product, category: r.category, brand: r.brand })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getBrandNameBySlug(slug: string): Promise<string | null> {
  const [row] = await db
    .select({ name: brands.name })
    .from(brands)
    .where(eq(brands.slug, slug))
    .limit(1);
  return row?.name ?? null;
}
