import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { getProductFormRefs } from "@/lib/actions/admin/refs";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdminPage();
  const refs = await getProductFormRefs();

  return (
    <div>
      <AdminPageHeader
        title="New product"
        subtitle="Add an item to the catalog"
        actions={
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to products
          </Link>
        }
      />
      <ProductForm mode="create" refs={refs} />
    </div>
  );
}
