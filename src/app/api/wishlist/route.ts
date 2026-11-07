import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";

/**
 * POST /api/wishlist  { ids: number[] } → { products: ProductCardData[] }
 *
 * Resolves wishlist store ids (kept client-side) to active products with the
 * minimal category/brand join ProductCard needs. Results preserve the caller's
 * id order so the wishlist keeps a stable order.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawIds = (body as { ids?: unknown } | null)?.ids;
  const ids =
    Array.isArray(rawIds)
      ? rawIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0)
          .slice(0, 100)
      : [];

  if (ids.length === 0) {
    return NextResponse.json({ products: [] });
  }

  try {
    const rows = await db
      .select({
        product: products,
        category: { id: categories.id, name: categories.name, slug: categories.slug },
        brand: { id: brands.id, name: brands.name, slug: brands.slug },
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(and(inArray(products.id, ids), eq(products.isActive, true)));

    const byId = new Map(
      rows.map((row) => [row.product.id, { ...row.product, category: row.category, brand: row.brand }])
    );

    const ordered = ids.map((id) => byId.get(id)).filter((p) => p !== undefined);
    return NextResponse.json({ products: ordered });
  } catch (error) {
    console.error("[api/wishlist] lookup failed:", error);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
