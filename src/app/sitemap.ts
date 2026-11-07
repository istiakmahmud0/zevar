import type { MetadataRoute } from "next";
import { db } from "@/db";
import { categories, collections, products } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/collections/all`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/track-order`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const cats = await db
      .select({ slug: categories.slug })
      .from(categories)
      .where(eq(categories.isActive, true));
    for (const c of cats) {
      entries.push({
        url: `${base}/collections/${c.slug}`,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }

    const cols = await db
      .select({ slug: collections.slug })
      .from(collections)
      .where(eq(collections.isActive, true));
    for (const c of cols) {
      entries.push({
        url: `${base}/collections/${c.slug}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    const prods = await db
      .select({ slug: products.slug, updatedAt: products.updatedAt })
      .from(products)
      .where(eq(products.isActive, true))
      .limit(5000);
    for (const p of prods) {
      entries.push({
        url: `${base}/products/${p.slug}`,
        lastModified: p.updatedAt ?? now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    // DB unavailable — static entries only
  }

  return entries;
}
