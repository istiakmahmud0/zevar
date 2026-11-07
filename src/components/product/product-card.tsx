"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProductCardData } from "@/lib/queries";
import { useCart } from "@/components/store/cart-store";
import { useWishlist, useWishlistHas } from "@/components/store/wishlist-store";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { QuickView } from "./quick-view";
import { cn, discountPercent } from "@/lib/utils";

const NEW_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
// evaluated once per page load at module scope, keeping render pure
const newBadgeCutoff = Date.now() - NEW_WINDOW_MS;
const IMAGE_SIZES = "(max-width:640px) 50vw, (max-width:1024px) 33vw, 20vw";

export interface ProductCardProps {
  product: ProductCardData;
  /** set for above-the-fold cards (LCP) */
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const inWishlist = useWishlistHas(product.id);
  const toggleWishlist = useWishlist((s) => s.toggle);

  const href = `/products/${product.slug}`;
  const discount = discountPercent(product.price, product.comparePrice);
  const isNew = new Date(product.createdAt).getTime() > newBadgeCutoff;
  const soldOut = product.stock <= 0;
  const image1 = product.images[0] ?? "";
  const image2 = product.images[1];

  function addToCart() {
    useCart.getState().addItem({
      productId: product.id,
      variantId: null,
      variantName: null,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      image: image1,
      price: product.price,
      qty: 1,
      maxQty: product.stock,
    });
    useCart.getState().open();
    toast.success("Added to cart", { description: product.name });
  }

  return (
    <article className="group relative flex h-full flex-col">
      {/* Image area */}
      <div className={cn("relative aspect-[4/5] overflow-hidden bg-cream", soldOut && "grayscale")}>
        <Link href={href} aria-label={product.name} className="absolute inset-0">
          {image1 && (
            <Image
              src={image1}
              alt={product.name}
              fill
              sizes={IMAGE_SIZES}
              priority={priority}
              className="object-cover"
            />
          )}
          {image2 && (
            <Image
              src={image2}
              alt=""
              fill
              sizes={IMAGE_SIZES}
              className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col items-start gap-1.5">
          {discount !== null && <Badge tone="sale">-{discount}%</Badge>}
          {isNew && <Badge tone="new">New</Badge>}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={inWishlist}
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center bg-white/90 text-ink transition-colors hover:text-emerald-900"
        >
          <Heart
            className={cn("h-4 w-4 transition-colors", inWishlist && "fill-gold-500 text-gold-500")}
            aria-hidden
          />
        </button>

        {/* Quick view — icon-only and always visible on mobile; labelled on hover (desktop) */}
        <button
          type="button"
          onClick={() => setQuickViewOpen(true)}
          className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5 bg-white/90 px-2.5 py-2 text-[10px] uppercase tracking-[0.14em] text-ink transition-opacity hover:text-emerald-900 md:bottom-16 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        >
          <Eye className="h-4 w-4" aria-hidden />
          <span className="hidden md:inline">Quick view</span>
        </button>

        {/* Sold out */}
        {soldOut && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <Badge tone="soldout" className="px-4 py-1.5 text-[11px]">
              Sold out
            </Badge>
          </div>
        )}

        {/* Add to cart hover bar (desktop) */}
        {!soldOut && (
          <button
            type="button"
            onClick={addToCart}
            className="absolute inset-x-0 bottom-0 z-20 hidden translate-y-full bg-ink/90 py-3 text-center text-xs uppercase tracking-[0.18em] text-white transition-transform duration-300 hover:bg-ink group-hover:translate-y-0 focus-visible:translate-y-0 md:block"
          >
            Add to cart
          </button>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col pt-3">
        {product.brand?.name && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{product.brand.name}</p>
        )}
        <p className="text-[11px] text-muted">SKU: {product.sku}</p>
        <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-ink">
          <Link href={href} className="link-underline">
            {product.name}
          </Link>
        </h3>
        <Price price={product.price} comparePrice={product.comparePrice} className="mt-2" />

        {/* Mobile add to cart */}
        {!soldOut && (
          <button
            type="button"
            onClick={addToCart}
            className="mt-3 w-full border border-ink py-2.5 text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white md:hidden"
          >
            Add to cart
          </button>
        )}
      </div>

      {quickViewOpen && <QuickView product={product} onClose={() => setQuickViewOpen(false)} />}
    </article>
  );
}
