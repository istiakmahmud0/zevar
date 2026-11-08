import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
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
 * Category mosaic that adapts to the number of departments so the grid
 * always fills the row — 3 renders as a boutique "window" (one tall
 * flagship tile beside two stacked tiles), 4 as an even row of
 * portraits, 5–6 as the classic 2-tall + 4-square mosaic.
 */
export function ShopByCategory({ categories, title, subtitle }: ShopByCategoryProps) {
  if (categories.length === 0) return null;
  const count = categories.length;

  let grid: ReactNode;
  if (count === 1) {
    grid = (
      <div className="mt-10 grid grid-cols-1 gap-4 lg:gap-6">
        <CategoryTile category={categories[0]} className="aspect-[16/10] lg:aspect-[21/9]" />
      </div>
    );
  } else if (count === 2) {
    grid = (
      <div className="mt-10 grid grid-cols-2 gap-4 lg:gap-6">
        {categories.map((category) => (
          <CategoryTile key={category.id} category={category} className="aspect-[3/4]" />
        ))}
      </div>
    );
  } else if (count === 3) {
    const [flagship, ...rest] = categories;
    grid = (
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-rows-2 lg:gap-6">
        <CategoryTile
          category={flagship}
          feature
          className="col-span-2 aspect-[16/10] lg:col-span-1 lg:aspect-auto lg:row-span-2"
        />
        {rest.map((category) => (
          <CategoryTile key={category.id} category={category} className="aspect-square lg:aspect-[16/9]" />
        ))}
      </div>
    );
  } else if (count === 4) {
    grid = (
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {categories.map((category) => (
          <CategoryTile key={category.id} category={category} className="aspect-[3/4]" />
        ))}
      </div>
    );
  } else {
    const tall = categories.slice(0, 2);
    const squares = categories.slice(2, 6);
    grid = (
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:grid-rows-2 lg:gap-6">
        {tall.map((category) => (
          <CategoryTile
            key={category.id}
            category={category}
            className="aspect-[3/4] lg:aspect-auto lg:row-span-2"
          />
        ))}
        {squares.map((category, index) => (
          <CategoryTile
            key={category.id}
            category={category}
            // exactly 5 tiles: widen the last square so the bottom row fills
            className={cn("aspect-square", count === 5 && index === squares.length - 1 && "lg:col-span-2")}
          />
        ))}
      </div>
    );
  }

  return (
    <section className="section-y">
      <div className="container-x">
        <SectionHeader eyebrow="Browse" title={title ?? "Shop by Category"} subtitle={subtitle} />
        {grid}
      </div>
    </section>
  );
}

function CategoryTile({
  category,
  feature = false,
  className,
}: {
  category: ShopByCategoryCategory;
  feature?: boolean;
  className?: string;
}) {
  const collections = category.children.length;

  return (
    <Link
      href={`/collections/${category.slug}`}
      className={cn(
        "group relative block overflow-hidden",
        !category.image && "bg-emerald-900",
        className
      )}
    >
      {category.image && (
        <Image
          src={category.image}
          alt={category.name}
          fill
          sizes={feature ? "(max-width:1024px) 100vw, 50vw" : "(max-width:640px) 50vw, 25vw"}
          className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />
      )}
      {category.image && (
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/10"
        />
      )}
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
        {collections > 0 && (
          <span className="text-[10px] uppercase tracking-[0.28em] text-gold-300">
            {collections} {collections === 1 ? "Collection" : "Collections"}
          </span>
        )}
        <span
          className={cn(
            "font-serif text-white",
            feature ? "text-3xl lg:text-4xl" : "text-xl lg:text-2xl"
          )}
        >
          {category.name}
        </span>
        <span
          aria-hidden
          className={cn(
            "h-px bg-gold-300 transition-all duration-500",
            feature ? "w-12 group-hover:w-16" : "w-8 group-hover:w-12"
          )}
        />
        <span className="text-[10px] uppercase tracking-[0.22em] text-white/0 transition-colors duration-300 group-hover:text-gold-300">
          Shop Now
        </span>
      </span>
    </Link>
  );
}
