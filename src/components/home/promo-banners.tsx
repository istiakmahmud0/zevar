import Image from "next/image";
import Link from "next/link";

export interface PromoBanner {
  image?: string;
  title?: string;
  text?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

/** Two-up overlay CTA cards. */
export function PromoBanners({ banners }: { banners: PromoBanner[] }) {
  const valid = banners.filter((banner) => banner.title || banner.image);
  if (valid.length === 0) return null;

  return (
    <section className="section-y">
      <div className="container-x grid gap-6 md:grid-cols-2">
        {valid.slice(0, 2).map((banner, index) => (
          <Link
            key={index}
            href={banner.ctaUrl ?? "/collections/all"}
            className="group relative block h-[300px] overflow-hidden bg-emerald-900 sm:h-[360px]"
          >
            {banner.image && (
              <Image
                src={banner.image}
                alt={banner.title ?? ""}
                fill
                sizes="(max-width:768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            {banner.image && (
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"
              />
            )}
            <span className="absolute inset-x-8 bottom-8">
              {banner.title && (
                <span className="block font-serif text-3xl text-white sm:text-4xl">
                  {banner.title}
                </span>
              )}
              {banner.text && (
                <span className="mt-2 block max-w-md text-sm leading-relaxed text-white/75">
                  {banner.text}
                </span>
              )}
              {banner.ctaLabel && (
                <span className="link-underline mt-4 inline-block text-[11px] uppercase tracking-[0.22em] text-gold-300">
                  {banner.ctaLabel} →
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
