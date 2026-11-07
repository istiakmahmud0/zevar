"use client";

import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";
import type { HeroSlide } from "@/db/schema";
import { cn } from "@/lib/utils";

const AUTO_ADVANCE_MS = 6000;

/**
 * Full-bleed hero slideshow: embla-driven, auto-advances every 6s,
 * pauses on hover, and disables auto-advance for reduced motion.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const valid = slides.filter((slide) => slide.image);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: valid.length > 1 });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    // initial indicator state (deferred out of the effect body)
    const raf = requestAnimationFrame(onSelect);
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      cancelAnimationFrame(raf);
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi || valid.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const root = emblaApi.rootNode();
    const start = () => {
      if (!timer) timer = setInterval(() => emblaApi.scrollNext(), AUTO_ADVANCE_MS);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    start();
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    return () => {
      stop();
      root.removeEventListener("mouseenter", stop);
      root.removeEventListener("mouseleave", start);
    };
  }, [emblaApi, valid.length]);

  if (valid.length === 0) return null;

  return (
    <section
      aria-label="Featured collections"
      className="relative h-[70vh] min-h-[480px] overflow-hidden bg-emerald-900"
    >
      <div className="h-full overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {valid.map((slide, index) => (
            <div key={slide.id} className="relative h-full min-w-0 flex-[0_0_100%]">
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent"
              />
              <div className="container-x relative flex h-full items-center">
                <div className="max-w-xl pb-12">
                  {slide.eyebrow && (
                    <p className="animate-slide-up text-xs uppercase tracking-[0.3em] text-gold-300">
                      {slide.eyebrow}
                    </p>
                  )}
                  <h2 className="mt-4 animate-slide-up font-serif text-5xl font-medium leading-[1.05] text-white lg:text-7xl">
                    {slide.title}
                  </h2>
                  {slide.subtitle && (
                    <p className="mt-5 max-w-md animate-slide-up text-sm leading-relaxed text-white/80 sm:text-base">
                      {slide.subtitle}
                    </p>
                  )}
                  <Link
                    href={slide.ctaUrl}
                    className="mt-8 inline-flex animate-slide-up items-center justify-center bg-gold-500 px-8 py-4 text-[13px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-gold-300"
                  >
                    {slide.ctaLabel}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {valid.length > 1 && (
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          {valid.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => emblaApi?.scrollTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === selected}
              className={cn(
                "h-[3px] w-10 transition-colors",
                index === selected ? "bg-gold-500" : "bg-white/40 hover:bg-white/70"
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
