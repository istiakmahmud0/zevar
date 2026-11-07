"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface GalleryProps {
  images: string[];
  alt: string;
}

/**
 * Product gallery: 4:5 main image with cursor-following zoom (desktop,
 * pointer:fine only), thumbnail column (row on mobile), click-to-open
 * lightbox with ESC/arrow-key navigation.
 */
export function Gallery({ images, alt }: GalleryProps) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const total = images.length;
  const showPrev = useCallback(() => setActive((a) => (a - 1 + total) % total), [total]);
  const showNext = useCallback(() => setActive((a) => (a + 1) % total), [total]);

  if (total === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-cream text-xs uppercase tracking-[0.18em] text-muted">
        No image available
      </div>
    );
  }

  function handleMouseEnter() {
    if (window.matchMedia("(pointer: fine)").matches) setZoomed(true);
  }

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin(`${x}% ${y}%`);
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row-reverse md:items-start">
      {/* Main image */}
      <div className="relative flex-1">
        <button
          type="button"
          aria-label="Open image in full screen"
          onClick={() => setLightboxOpen(true)}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setZoomed(false)}
          onMouseMove={handleMouseMove}
          className="relative block aspect-[4/5] w-full cursor-pointer overflow-hidden bg-cream [@media(pointer:fine)]:cursor-zoom-in"
        >
          <Image
            key={images[active]}
            src={images[active]}
            alt={alt}
            fill
            sizes="(max-width: 1024px) 100vw, 600px"
            priority
            className={cn(
              "object-cover transition-transform duration-200 ease-out",
              zoomed && "scale-[1.8]"
            )}
            style={{ transformOrigin: origin }}
          />
        </button>
        {total > 1 && (
          <p
            aria-hidden
            className="pointer-events-none absolute bottom-3 right-3 bg-white/85 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-muted"
          >
            {active + 1} / {total}
          </p>
        )}
      </div>

      {/* Thumbnails: column on desktop (left via flex-row-reverse), row on mobile */}
      {total > 1 && (
        <div className="hide-scrollbar flex gap-3 overflow-x-auto md:max-h-[640px] md:w-24 md:flex-col md:overflow-y-auto md:overflow-x-visible">
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => {
                setActive(i);
                setZoomed(false);
              }}
              aria-label={`Show image ${i + 1} of ${total}`}
              aria-current={i === active ? "true" : undefined}
              className={cn(
                "relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-cream transition-shadow",
                i === active ? "ring-2 ring-gold-500" : "ring-1 ring-transparent hover:ring-line"
              )}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <Lightbox
          images={images}
          alt={alt}
          index={active}
          onClose={() => setLightboxOpen(false)}
          onPrev={showPrev}
          onNext={showNext}
        />
      )}
    </div>
  );
}

interface LightboxProps {
  images: string[];
  alt: string;
  index: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

function Lightbox({ images, alt, index, onClose, onPrev, onNext }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const total = images.length;

  // ESC / arrow navigation, Tab trap, body scroll lock
  useEffect(() => {
    dialogRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onPrev();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onNext();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const dialog = dialogRef.current;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-ink/95"
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} image viewer`}
    >
      <div className="flex items-center justify-between p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-white/70">
          {index + 1} / {total}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className="flex h-10 w-10 items-center justify-center text-white transition-colors hover:text-gold-300"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <button
          type="button"
          aria-label="Close image viewer"
          onClick={onClose}
          tabIndex={-1}
          className="absolute inset-0"
        />
        <div ref={dialogRef} tabIndex={-1} className="relative h-full w-full outline-none">
          <div className="relative mx-auto h-full w-full max-w-5xl px-16 pb-6">
            <Image
              key={images[index]}
              src={images[index]}
              alt={alt}
              fill
              sizes="100vw"
              priority
              className="object-contain"
            />
          </div>

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next image"
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
