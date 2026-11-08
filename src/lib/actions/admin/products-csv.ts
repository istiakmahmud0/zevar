"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products } from "@/db/schema";
import { slugify } from "@/lib/utils";
import {
  csvBool,
  csvInt,
  csvRowsToObjects,
  parseCsv,
} from "@/lib/admin-csv";
import { assertAdminSession } from "./session";
import { revalidateStore } from "./shared";
import { GENDERS } from "./types";

export interface CsvImportState {
  ok?: boolean;
  error?: string;
  created?: number;
  updated?: number;
  failed?: { row: number; reason: string }[];
}

/**
 * Bulk product import from a CSV file (FormData field "file").
 * - Rows are matched by SKU: existing SKUs are updated, new SKUs created.
 * - `category` matches a sub-category (or top category) by name or slug.
 * - `tags` and `images` are semicolon-separated inside one cell.
 * - Blank optional cells keep the existing value (or the default for new rows).
 */
export async function importProductsCsv(_prev: CsvImportState | null, formData: FormData): Promise<CsvImportState> {
  if (!(await assertAdminSession())) {
    return { ok: false, error: "Your session expired. Please sign in again." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a CSV file first." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { ok: false, error: "File is too large (max 2 MB)." };
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: "Could not read the file." };
  }

  const { rows } = csvRowsToObjects(parseCsv(text));
  if (rows.length === 0) {
    return { ok: false, error: "The file has no data rows." };
  }

  // Resolve categories + brands by name or slug (case-insensitive)
  const [allCategories, allBrands] = await Promise.all([
    db.select({ id: categories.id, name: categories.name, slug: categories.slug }).from(categories),
    db.select({ id: brands.id, name: brands.name, slug: brands.slug }).from(brands),
  ]);
  const catKey = (s: string) => s.trim().toLowerCase();
  const categoryByKey = new Map<string, number>();
  for (const c of allCategories) {
    categoryByKey.set(catKey(c.name), c.id);
    categoryByKey.set(catKey(c.slug), c.id);
  }
  const brandByKey = new Map<string, number>();
  for (const b of allBrands) {
    brandByKey.set(catKey(b.name), b.id);
    brandByKey.set(catKey(b.slug), b.id);
  }

  const failed: { row: number; reason: string }[] = [];
  let created = 0;
  let updated = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNo = i + 2; // +1 header, +1 one-based
    try {
      const name = row.name ?? "";
      const sku = row.sku ?? "";
      const categoryCell = row.category ?? "";
      const price = csvInt(row.price ?? "");

      if (!name) throw new Error("name is required");
      if (!sku) throw new Error("sku is required");
      if (!categoryCell) throw new Error("category is required");
      if (price == null || price <= 0) throw new Error("price must be a whole number greater than 0");

      const categoryId = categoryByKey.get(catKey(categoryCell));
      if (!categoryId) throw new Error(`category not found: "${categoryCell}"`);

      const gender = (row.gender ?? "").toLowerCase();
      if (gender && !GENDERS.includes(gender as (typeof GENDERS)[number])) {
        throw new Error(`gender must be one of: ${GENDERS.join(", ")}`);
      }

      const stock = csvInt(row.stock ?? "");
      if (row.stock && (stock == null || stock < 0)) throw new Error("stock must be a whole number ≥ 0");
      const comparePrice = csvInt(row.comparePrice ?? "");
      if (row.comparePrice && (comparePrice == null || comparePrice <= 0)) {
        throw new Error("comparePrice must be a whole number greater than 0");
      }

      const brandId = row.brand ? (brandByKey.get(catKey(row.brand)) ?? null) : null;
      if (row.brand && !brandId) throw new Error(`brand not found: "${row.brand}"`);

      const tags = (row.tags ?? "").split(";").map((t) => t.trim()).filter(Boolean).slice(0, 20);
      const images = (row.images ?? "").split(";").map((t) => t.trim()).filter(Boolean).slice(0, 12);

      const [existing] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.sku, sku))
        .limit(1);

      if (existing) {
        // Update: only overwrite cells that are not blank
        await db
          .update(products)
          .set({
            name,
            slug: row.slug ? slugify(row.slug) : undefined,
            categoryId,
            brandId: row.brand ? brandId : undefined,
            gender: (gender || undefined) as typeof products.$inferInsert.gender,
            price,
            comparePrice: row.comparePrice ? comparePrice : undefined,
            stock: stock ?? undefined,
            description: row.description ? row.description : undefined,
            tags: row.tags ? tags : undefined,
            images: row.images ? images : undefined,
            isActive: csvBool(row.isActive ?? "") ?? undefined,
            isFeatured: csvBool(row.isFeatured ?? "") ?? undefined,
            isBestSeller: csvBool(row.isBestSeller ?? "") ?? undefined,
          })
          .where(eq(products.id, existing.id));
        updated++;
      } else {
        await db.insert(products).values({
          name,
          slug: slugify(row.slug || name),
          sku,
          description: row.description || null,
          categoryId,
          brandId,
          gender: (gender || "unisex") as typeof products.$inferInsert.gender,
          price,
          comparePrice: row.comparePrice ? comparePrice : null,
          stock: stock ?? 0,
          images,
          specs: [],
          tags,
          isActive: csvBool(row.isActive ?? "") ?? true,
          isFeatured: csvBool(row.isFeatured ?? "") ?? false,
          isBestSeller: csvBool(row.isBestSeller ?? "") ?? false,
          seoTitle: name,
          seoDescription: `Shop the ${name} at Zevar by Zahid — ৳${price.toLocaleString("en-IN")} with cash on delivery across Bangladesh.`,
        });
        created++;
      }
    } catch (e) {
      failed.push({ row: rowNo, reason: e instanceof Error ? e.message : "unknown error" });
    }
  }

  if (created > 0 || updated > 0) revalidateStore();

  return {
    ok: failed.length === 0,
    created,
    updated,
    failed: failed.slice(0, 25), // keep the summary readable
    error: failed.length > 0 ? `${failed.length} row(s) could not be imported.` : undefined,
  };
}
