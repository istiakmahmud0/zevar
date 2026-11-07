"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/queries";
import { SectionHeader } from "@/components/ui/section-header";
import { ProductCard } from "./product-card";
import { cn } from "@/lib/utils";

/** Tab rendered above the carousel — either a switcher (onClick) or a plain link (href). */
export interface CarouselTab {
  label: string;
  href?: string;
  active?: boolean;
  onClick?: () => void;
}

export interface ProductCarouselProps {
  items: ProductCardData[];
  eyebrow?: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  tabs?: CarouselTab[];
  className?: string;
}

export function ProductCarousel({
  items,
  eyebrow,
  title,
  subtitle,
  viewAllHref,
  tabs,
  className,
}: ProductCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    slidesToScroll: 1,
    dragFree: true,
    containScroll: "trimSnaps",
  });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    // initial arrow state (deferred out of the effect body)
    const raf = requestAnimationFrame(updateArrows);
    emblaApi.on("select", updateArrows).on("reInit", updateArrows);
    return () => {
      cancelAnimationFrame(raf);
      emblaApi.off("select", updateArrows).off("reInit", updateArrows);
    };
  }, [emblaApi, updateArrows]);

  return (
    <section className={cn("section-y", className)}>
      <div className="container-x">
        <div className="relative">
          <SectionHeader
            eyebrow={eyebrow}
            title={title}
            subtitle={subtitle}
            viewAllHref={viewAllHref}
          />
          <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 gap-2 md:flex">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="Previous products"
              className={cn(
                "flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink",
                !canPrev && "pointer-events-none invisible"
              )}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="Next products"
              className={cn(
                "flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink",
                !canNext && "pointer-events-none invisible"
              )}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>

        {tabs && tabs.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
            {tabs.map((tab) =>
              tab.onClick ? (
                <button
                  key={tab.label}
                  type="button"
                  onClick={tab.onClick}
                  aria-pressed={tab.active}
                  className={cn(
                    "border-b-2 pb-1 text-xs uppercase tracking-[0.18em] transition-colors",
                    tab.active
                      ? "border-gold-500 text-ink"
                      : "border-transparent text-muted hover:text-ink"
                  )}
                >
                  {tab.label}
                </button>
              ) : (
                <a
                  key={tab.label}
                  href={tab.href ?? "#"}
                  className="border-b-2 border-transparent pb-1 text-xs uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink"
                >
                  {tab.label}
                </a>
              )
            )}
          </div>
        )}

        <div className="mt-8 overflow-hidden" ref={emblaRef}>
          <div className="flex gap-4 sm:gap-6">
            {items.map((product) => (
              <div key={product.id} className="w-[46%] shrink-0 sm:w-[31%] lg:w-[19%]">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface ProductTabsCarouselProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  tabs: {
    label: string;
    items: ProductCardData[];
    viewAllHref?: string;
  }[];
  className?: string;
}

/** Tabbed carousel: tabs switch which product list is shown (one carousel at a time). */
export function ProductTabsCarousel({
  eyebrow,
  title,
  subtitle,
  viewAllHref,
  tabs,
  className,
}: ProductTabsCarouselProps) {
  const [active, setActive] = useState(0);
  const current = tabs[active];
  if (!current) return null;

  return (
    <ProductCarousel
      key={active}
      className={className}
      items={current.items}
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      viewAllHref={current.viewAllHref ?? viewAllHref}
      tabs={tabs.map((tab, i) => ({
        label: tab.label,
        active: i === active,
        onClick: () => setActive(i),
      }))}
    />
  );
}
