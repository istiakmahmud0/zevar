import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { productColors, products, productVariants } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { getProductFormRefs } from "@/lib/actions/admin/refs";
import type { Gender } from "@/lib/actions/admin/types";
import { AdminPageHeader, StatusBadge } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product) notFound();

  const [variantRows, colorRows, refs] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.id)),
    db
      .select({ colorId: productColors.colorId })
      .from(productColors)
      .where(eq(productColors.productId, productId)),
    getProductFormRefs(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title={product.name}
        subtitle={`Editing SKU ${product.sku}`}
        actions={
          <div className="flex items-center gap-4">
            <StatusBadge tone={product.isActive ? "active" : "inactive"} />
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              Back to products
            </Link>
          </div>
        }
      />
      <ProductForm
        mode="edit"
        refs={refs}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          description: product.description,
          categoryId: product.categoryId,
          brandId: product.brandId,
          gender: (product.gender ?? "unisex") as Gender,
          price: product.price,
          comparePrice: product.comparePrice,
          stock: product.stock,
          images: product.images ?? [],
          specs: product.specs ?? [],
          tags: product.tags ?? [],
          colorIds: colorRows.map((r) => r.colorId),
          variants: variantRows.map((v) => ({
            id: v.id,
            name: v.name,
            colorId: v.colorId,
            size: v.size ?? "",
            sku: v.sku ?? "",
            price: v.price,
            stock: v.stock,
            image: v.image,
          })),
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          isBestSeller: product.isBestSeller,
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
        }}
      />
    </div>
  );
}
