import Image from "next/image";
import Link from "next/link";
import type { Collection } from "@/db/schema";
import { SectionHeader } from "@/components/ui/section-header";
import { cn } from "@/lib/utils";

export interface FeaturedCollectionsProps {
  collections: Collection[];
  title?: string;
  subtitle?: string;
}

/** Three editorial image cards for featured collections. */
export function FeaturedCollections({ collections, title, subtitle }: FeaturedCollectionsProps) {
  if (collections.length === 0) return null;

  return (
    <section className="section-y">
      <div className="container-x">
        <SectionHeader
          eyebrow="Curated"
          title={title ?? "Featured Collections"}
          subtitle={subtitle}
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => {
            const hasImage = Boolean(collection.image);
            return (
              <Link
                key={collection.id}
                href={`/collections/${collection.slug}`}
                className={cn(
                  "group relative block aspect-[4/5] overflow-hidden",
                  hasImage ? "bg-emerald-50" : "bg-emerald-900"
                )}
              >
                {collection.image && (
                  <Image
                    src={collection.image}
                    alt={collection.title}
                    fill
                    sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                {hasImage && (
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                  />
                )}
                <span className="absolute inset-x-6 bottom-6">
                  <span className="block font-serif text-2xl text-white sm:text-3xl">
                    {collection.title}
                  </span>
                  <span className="link-underline mt-2 inline-block text-[11px] uppercase tracking-[0.22em] text-gold-300">
                    Shop Now →
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
