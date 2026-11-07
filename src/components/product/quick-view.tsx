"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ProductCardData, ProductVariant } from "@/lib/queries";
import { useCart } from "@/components/store/cart-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cn } from "@/lib/utils";

export interface QuickViewProps {
  product: ProductCardData;
  /** optional variants; when absent or <=1 the simple (no-chip) layout is shown */
  variants?: ProductVariant[];
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function QuickView({ product, variants, onClose }: QuickViewProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [qty, setQty] = useState(1);
  const hasChips = (variants?.length ?? 0) > 1;
  const [variantIndex, setVariantIndex] = useState(0);
  const activeVariant = hasChips ? variants![variantIndex] : null;

  const soldOut = (activeVariant?.stock ?? product.stock) <= 0;
  const price = activeVariant?.price ?? product.price;
  const image = activeVariant?.image || product.images[0] || "";
  const productHref = `/products/${product.slug}`;

  // ESC to close, focus trap, body scroll lock
  useEffect(() => {
    const panel = panelRef.current;
    panel?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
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
  }, [onClose]);

  function addToCart() {
    useCart.getState().addItem({
      productId: product.id,
      variantId: activeVariant?.id ?? null,
      variantName: activeVariant?.name ?? null,
      slug: product.slug,
      name: product.name,
      sku: activeVariant?.sku || product.sku,
      image,
      price,
      qty,
      maxQty: activeVariant?.stock ?? product.stock,
    });
    useCart.getState().open();
    toast.success("Added to cart", { description: product.name });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="animate-slide-up relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-y-auto bg-white shadow-[0_24px_80px_rgba(20,20,20,0.18)] outline-none md:flex-row"
      >
        <button
          type="button"
          aria-label="Close quick view"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center bg-white/90 text-ink transition-colors hover:text-emerald-900"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        {/* Image */}
        <div className="relative aspect-[4/5] w-full shrink-0 bg-cream md:aspect-auto md:w-1/2">
          {image ? (
            <Image
              src={image}
              alt={product.name}
              fill
              sizes="(max-width:768px) 100vw, 384px"
              className={cn("object-cover", soldOut && "grayscale")}
            />
          ) : null}
          {soldOut && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Badge tone="soldout" className="px-4 py-1.5 text-[11px]">
                Sold out
              </Badge>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-1 flex-col p-6 sm:p-8">
          {product.brand?.name && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{product.brand.name}</p>
          )}
          <h3 className="mt-1 font-serif text-2xl font-medium leading-tight text-ink sm:text-3xl">
            {product.name}
          </h3>
          <Price price={price} comparePrice={product.comparePrice} className="mt-3" />
          <p className="mt-1 text-[11px] text-muted">SKU: {product.sku}</p>

          {product.description && (
            <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted">
              {product.description}
            </p>
          )}

          {hasChips && (
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Option</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants!.map((variant, i) => (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={i === variantIndex}
                    onClick={() => {
                      setVariantIndex(i);
                      setQty(1);
                    }}
                    className={cn(
                      "border px-3 py-1.5 text-xs transition-colors",
                      i === variantIndex
                        ? "border-ink bg-ink text-white"
                        : "border-line text-ink hover:border-ink"
                    )}
                  >
                    {variant.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-4">
            <QuantityStepper
              value={qty}
              onChange={setQty}
              max={activeVariant?.stock ?? product.stock}
            />
            {!soldOut && (
              <p className="text-[11px] text-muted">
                {Math.min(product.stock, activeVariant?.stock ?? product.stock)} in stock
              </p>
            )}
          </div>

          <Button
            onClick={addToCart}
            disabled={soldOut}
            className="mt-5 w-full"
            size="lg"
          >
            {soldOut ? "Sold out" : "Add to cart"}
          </Button>

          <Link
            href={productHref}
            onClick={onClose}
            className="link-underline mt-4 self-center text-xs uppercase tracking-[0.18em] text-ink"
          >
            View full details →
          </Link>
        </div>
      </div>
    </div>
  );
}
