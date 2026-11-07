import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/queries";
import { SectionHeader } from "@/components/ui/section-header";
import { cn } from "@/lib/utils";

export type ShopByCategoryCategory = Category & { children: Category[] };

export interface ShopByCategoryProps {
  categories: ShopByCategoryCategory[];
  title?: string;
  subtitle?: string;
}

/**
 * "2 + 4" category grid: two tall tiles (left column, full height on lg)
 * plus four square tiles.
 */
export function ShopByCategory({ categories, title, subtitle }: ShopByCategoryProps) {
  if (categories.length === 0) return null;
  const tall = categories.slice(0, 2);
  const squares = categories.slice(2, 6);

  return (
    <section className="section-y">
      <div className="container-x">
        <SectionHeader eyebrow="Browse" title={title ?? "Shop by Category"} subtitle={subtitle} />
        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:grid-rows-2 lg:gap-6">
          {tall.map((category) => (
            <CategoryTile key={category.id} category={category} tall />
          ))}
          {squares.map((category) => (
            <CategoryTile key={category.id} category={category} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryTile({ category, tall = false }: { category: Category; tall?: boolean }) {
  return (
    <Link
      href={`/collections/${category.slug}`}
      className={cn(
        "group relative block overflow-hidden",
        tall
          ? "aspect-[3/4] lg:row-span-2 lg:aspect-auto lg:h-full lg:min-h-0"
          : "aspect-square",
        !category.image && "bg-emerald-900"
      )}
    >
      {category.image && (
        <Image
          src={category.image}
          alt=""
          fill
          sizes={tall ? "(max-width:1024px) 50vw, 25vw" : "(max-width:640px) 50vw, 25vw"}
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      )}
      {category.image && (
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
        />
      )}
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
        <span className="font-serif text-2xl text-white">{category.name}</span>
        <span className="text-[10px] uppercase tracking-[0.22em] text-gold-300 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          Shop Now
        </span>
      </span>
    </Link>
  );
}
