import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { productsToCsv, type ProductCsvRow } from "@/lib/admin-csv";

/** CSV export of the whole catalog — admin only. */
export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    return new Response("Unauthorized", { status: 401 });
  }

  const rows = await db
    .select({ product: products, categoryName: categories.name, brandName: brands.name })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(brands, eq(brands.id, products.brandId))
    .orderBy(asc(products.sku));

  const csv = productsToCsv(
    rows.map(({ product: p, categoryName, brandName }) => ({
      name: p.name,
      sku: p.sku,
      slug: p.slug,
      category: categoryName ?? "",
      brand: brandName ?? "",
      gender: p.gender ?? "",
      price: String(p.price),
      comparePrice: p.comparePrice != null ? String(p.comparePrice) : "",
      stock: String(p.stock),
      description: p.description ?? "",
      tags: (p.tags ?? []).join(";"),
      images: (p.images ?? []).join(";"),
      isActive: String(p.isActive),
      isFeatured: String(p.isFeatured),
      isBestSeller: String(p.isBestSeller),
    })) satisfies ProductCsvRow[]
  );

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zevar-products-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
