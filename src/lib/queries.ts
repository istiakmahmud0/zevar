import "server-only";
import { db } from "@/db";
import {
  brands,
  categories,
  collectionProducts,
  collections,
  colors,
  heroSlides,
  homepageSections,
  megaMenuGroups,
  megaMenuLinks,
  megaMenuPromos,
  megaMenus,
  productColors,
  productVariants,
  products,
  type Category,
  type Color,
  type Product,
  type Brand,
  type ProductVariant,
} from "@/db/schema";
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
import { cache } from "react";

export type { Product, Category, Brand, Color, ProductVariant };

export type ProductCardData = Product & {
  category: Pick<Category, "id" | "name" | "slug"> | null;
  brand: Pick<Brand, "id" | "name" | "slug"> | null;
};

/* ----------------------------- Categories ----------------------------- */

export const getCategoryTree = cache(async (): Promise<(Category & { children: Category[] })[]> => {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  const tops = rows.filter((r) => r.parentId == null);
  return tops.map((t) => ({ ...t, children: rows.filter((r) => r.parentId === t.id) }));
});

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return row ?? null;
}

async function categoryAndChildrenIds(slug: string): Promise<number[]> {
  const cat = await getCategoryBySlug(slug);
  if (!cat) return [];
  const children = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.parentId, cat.id));
  return [cat.id, ...children.map((c) => c.id)];
}

/* ------------------------------ Mega menu ------------------------------ */

export const getMegaMenu = cache(async () => {
  const menus = await db
    .select()
    .from(megaMenus)
    .where(eq(megaMenus.isActive, true))
    .orderBy(asc(megaMenus.sortOrder));
  if (menus.length === 0) return [];

  const menuIds = menus.map((m) => m.id);
  const groups = await db
    .select()
    .from(megaMenuGroups)
    .where(inArray(megaMenuGroups.menuId, menuIds))
    .orderBy(asc(megaMenuGroups.sortOrder));
  const groupIds = groups.map((g) => g.id);
  const links = groupIds.length
    ? await db
        .select()
        .from(megaMenuLinks)
        .where(inArray(megaMenuLinks.groupId, groupIds))
        .orderBy(asc(megaMenuLinks.sortOrder))
    : [];
  const promos = await db
    .select()
    .from(megaMenuPromos)
    .where(inArray(megaMenuPromos.menuId, menuIds))
    .orderBy(asc(megaMenuPromos.sortOrder));

  return menus.map((menu) => ({
    ...menu,
    groups: groups
      .filter((g) => g.menuId === menu.id)
      .map((g) => ({
        ...g,
        links: links.filter((l) => l.groupId === g.id),
      })),
    promos: promos.filter((p) => p.menuId === menu.id),
  }));
});

export type MegaMenuData = Awaited<ReturnType<typeof getMegaMenu>>;

/* ---------------------------- Homepage ---------------------------- */

export const getHomepageSections = cache(async () => {
  return db
    .select()
    .from(homepageSections)
    .where(eq(homepageSections.isActive, true))
    .orderBy(asc(homepageSections.sortOrder));
});

export const getHeroSlides = cache(async () => {
  return db
    .select()
    .from(heroSlides)
    .where(eq(heroSlides.isActive, true))
    .orderBy(asc(heroSlides.sortOrder));
});

/* ------------------------------ Products ------------------------------ */

export type ProductFilters = {
  categorySlug?: string;
  collectionSlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  colorSlugs?: string[];
  genders?: string[];
  availability?: "in" | "out";
  sort?: string;
  page?: number;
  perPage?: number;
};

export type ProductListResult = {
  items: ProductCardData[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

function buildConditions(filters: ProductFilters): SQL[] {
  const conds: SQL[] = [eq(products.isActive, true) as SQL];

  if (filters.categorySlug && filters.categorySlug !== "all") {
    // async part handled by caller
  }
  if (filters.minPrice != null) conds.push(gte(products.price, filters.minPrice) as SQL);
  if (filters.maxPrice != null) conds.push(lte(products.price, filters.maxPrice) as SQL);
  if (filters.genders?.length) {
    conds.push(
      or(
        ...filters.genders.map((g) => eq(products.gender, g as "men" | "women" | "girls" | "unisex"))
      ) as SQL
    );
  }
  if (filters.availability === "in") conds.push(sql`${products.stock} > 0` as SQL);
  if (filters.availability === "out") conds.push(sql`${products.stock} <= 0` as SQL);
  if (filters.search) {
    const q = `%${filters.search}%`;
    conds.push(
      or(
        ilike(products.name, q),
        ilike(products.sku, q),
        ilike(products.description, q),
        sql`${products.tags}::text ILIKE ${q}`
      ) as SQL
    );
  }
  return conds;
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
    case "oldest":
      return [asc(products.createdAt)];
    case "featured":
      return [desc(products.isFeatured), desc(products.createdAt)];
    case "newest":
    default:
      return [desc(products.createdAt)];
  }
}

export async function listProducts(filters: ProductFilters): Promise<ProductListResult> {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = filters.perPage ?? 24;
  const conds = buildConditions(filters);

  if (filters.categorySlug && filters.categorySlug !== "all") {
    const ids = await categoryAndChildrenIds(filters.categorySlug);
    conds.push(ids.length ? inArray(products.categoryId, ids) as SQL : sql`false` as SQL);
  }

  if (filters.colorSlugs?.length) {
    conds.push(
      sql`EXISTS (
        SELECT 1 FROM ${productColors}
        JOIN ${colors} ON ${colors.id} = ${productColors.colorId}
        WHERE ${productColors.productId} = ${products.id}
          AND ${colors.slug} IN (${sql.join(
            filters.colorSlugs.map((s) => sql`${s}`),
            sql`, `
          )})
      )` as SQL
    );
  }

  let collectionProductIds: number[] | null = null;
  if (filters.collectionSlug && filters.collectionSlug !== "all") {
    const [col] = await db
      .select()
      .from(collections)
      .where(eq(collections.slug, filters.collectionSlug))
      .limit(1);
    if (!col) {
      return { items: [], total: 0, page, perPage, totalPages: 0 };
    }
    switch (col.type) {
      case "manual": {
        const rows = await db
          .select({ id: collectionProducts.productId })
          .from(collectionProducts)
          .where(eq(collectionProducts.collectionId, col.id))
          .orderBy(asc(collectionProducts.sortOrder));
        collectionProductIds = rows.map((r) => r.id);
        if (collectionProductIds.length === 0)
          return { items: [], total: 0, page, perPage, totalPages: 0 };
        conds.push(inArray(products.id, collectionProductIds) as SQL);
        break;
      }
      case "new":
        break; // newest first is default sort
      case "bestseller":
        conds.push(eq(products.isBestSeller, true) as SQL);
        break;
      case "featured":
        conds.push(eq(products.isFeatured, true) as SQL);
        break;
      case "sale":
        conds.push(sql`${products.comparePrice} > ${products.price}` as SQL);
        break;
      case "category": {
        if (col.categoryId) {
          conds.push(eq(products.categoryId, col.categoryId) as SQL);
        }
        break;
      }
    }
  }

  const where = and(...conds);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(where);

  const items = await db
    .select({
      product: products,
      category: { id: categories.id, name: categories.name, slug: categories.slug },
      brand: { id: brands.id, name: brands.name, slug: brands.slug },
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(where)
    .orderBy(...orderByClause(filters.sort))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const total = countRow?.count ?? 0;
  return {
    items: items.map((r) => ({ ...r.product, category: r.category, brand: r.brand })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

/** Products for a source spec used by homepage sections & collections. */
export async function getProductsForSource(
  source: { type: string; slug?: string; limit?: number },
  limit = 12
): Promise<ProductCardData[]> {
  const result = await listProducts({
    categorySlug: source.type === "category" ? source.slug : undefined,
    collectionSlug: source.type === "collection" ? source.slug : undefined,
    sort: source.type === "bestseller" ? "best-selling" : "newest",
    perPage: source.limit ?? limit,
    page: 1,
  });
  if (source.type === "bestseller") {
    const r2 = await listProducts({
      sort: "best-selling",
      perPage: source.limit ?? limit,
    });
    return r2.items;
  }
  return result.items;
}

export async function getProductBySlug(slug: string) {
  const [row] = await db
    .select({
      product: products,
      category: categories,
      brand: brands,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!row) return null;

  const variants = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, row.product.id))
    .orderBy(asc(productVariants.sortOrder));

  const colorRows = await db
    .select({ color: colors })
    .from(productColors)
    .innerJoin(colors, eq(colors.id, productColors.colorId))
    .where(eq(productColors.productId, row.product.id))
    .orderBy(asc(colors.sortOrder));

  return {
    ...row.product,
    category: row.category,
    brand: row.brand,
    variants,
    colors: colorRows.map((r) => r.color),
  };
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

export async function getRelatedProducts(
  product: Pick<Product, "id" | "categoryId">,
  limit = 8
): Promise<ProductCardData[]> {
  const conds: SQL[] = [eq(products.isActive, true) as SQL, sql`${products.id} <> ${product.id}` as SQL];
  if (product.categoryId) conds.push(eq(products.categoryId, product.categoryId) as SQL);
  const rows = await db
    .select({
      product: products,
      category: { id: categories.id, name: categories.name, slug: categories.slug },
      brand: { id: brands.id, name: brands.name, slug: brands.slug },
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(...conds))
    .orderBy(desc(products.salesCount))
    .limit(limit);
  return rows.map((r) => ({ ...r.product, category: r.category, brand: r.brand }));
}

export const getAllColors = cache(async (): Promise<Color[]> => {
  return db.select().from(colors).orderBy(asc(colors.sortOrder));
});

export async function getPriceBounds(): Promise<{ min: number; max: number }> {
  const [row] = await db
    .select({
      min: sql<number>`COALESCE(MIN(${products.price}), 0)::int`,
      max: sql<number>`COALESCE(MAX(${products.price}), 100000)::int`,
    })
    .from(products)
    .where(eq(products.isActive, true));
  return { min: row?.min ?? 0, max: row?.max ?? 100000 };
}

export async function getFeaturedCollections() {
  return db
    .select()
    .from(collections)
    .where(eq(collections.isActive, true))
    .orderBy(asc(collections.sortOrder));
}

export async function getCollectionBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(collections)
    .where(eq(collections.slug, slug))
    .limit(1);
  return row ?? null;
}

export const getAllBrands = cache(async () => {
  return db
    .select()
    .from(brands)
    .where(eq(brands.isActive, true))
    .orderBy(asc(brands.sortOrder));
});
