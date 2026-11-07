import Image from "next/image";
import Link from "next/link";
import type { Brand } from "@/db/schema";
import { SectionHeader } from "@/components/ui/section-header";

export interface BrandsStripProps {
  brands: Brand[];
  title?: string;
  subtitle?: string;
}

/** Brand tiles linking to the shop filtered by brand. */
export function BrandsStrip({ brands, title, subtitle }: BrandsStripProps) {
  if (brands.length === 0) return null;

  return (
    <section className="section-y">
      <div className="container-x">
        <SectionHeader eyebrow="Brands" title={title ?? "Our Brands"} subtitle={subtitle} />
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/collections/all?brand=${brand.slug}`}
              aria-label={`Shop ${brand.name}`}
              className="flex h-24 items-center justify-center border border-line bg-white px-4 transition-colors hover:border-gold-500"
            >
              {brand.logo ? (
                <Image
                  src={brand.logo}
                  alt={brand.name}
                  width={120}
                  height={40}
                  className="max-h-10 w-auto object-contain"
                />
              ) : (
                <span className="font-serif text-lg text-ink">{brand.name}</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
