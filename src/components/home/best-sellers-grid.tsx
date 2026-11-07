import { ProductCard } from "@/components/product/product-card";
import { SectionHeader } from "@/components/ui/section-header";
import type { ProductCardData } from "@/lib/queries";

export interface BestSellersGridProps {
  products: ProductCardData[];
  title?: string;
  subtitle?: string;
}

/** 2/4-column product grid (e.g. eight best sellers). */
export function BestSellersGrid({ products, title, subtitle }: BestSellersGridProps) {
  if (products.length === 0) return null;

  return (
    <section className="section-y">
      <div className="container-x">
        <SectionHeader eyebrow="Most Loved" title={title ?? "Best Sellers"} subtitle={subtitle} />
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </div>
      </div>
    </section>
  );
}
