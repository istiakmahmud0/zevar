"use client";

import Link from "next/link";
import { Banknote, RotateCcw, Truck } from "lucide-react";
import { useState } from "react";
import type { ProductDetail } from "@/lib/queries";
import type { SiteSettings } from "@/lib/settings";
import { Breadcrumbs } from "@/components/plp/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { cn, formatBDT } from "@/lib/utils";
import { Accordion } from "./accordion";
import { AddToCartPanel } from "./add-to-cart-panel";
import { VariantPicker } from "./variant-picker";

export interface ProductInfoProps {
  product: ProductDetail;
  settings: SiteSettings;
}

/**
 * Right-hand PDP column (sticky on desktop): breadcrumb, brand, title, price,
 * short description, variant picker, add-to-cart panel, trust badges and
 * accordions. Variant selection drives the effective price and stock.
 */
export function ProductInfo({ product, settings }: ProductInfoProps) {
  const hasVariants = product.variants.length > 1;
  const [variantId, setVariantId] = useState<number | null>(() => {
    if (!hasVariants) return null;
    const firstInStock = product.variants.find((v) => v.stock > 0);
    return (firstInStock ?? product.variants[0]).id;
  });

  const selectedVariant = hasVariants
    ? (product.variants.find((v) => v.id === variantId) ?? product.variants[0])
    : null;

  const price = selectedVariant?.price ?? product.price;
  const maxQty = selectedVariant?.stock ?? product.stock;
  const totalStock = hasVariants
    ? product.variants.reduce((n, v) => n + v.stock, 0)
    : product.stock;
  const soldOut = totalStock <= 0;

  const breadcrumbs = product.category
    ? [
        { label: product.category.name, href: `/collections/${product.category.slug}` },
        { label: product.name },
      ]
    : [{ label: product.name }];

  const shortDescription =
    product.description
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean)[0] ?? null;

  return (
    <div className="self-start lg:sticky lg:top-24">
      <Breadcrumbs items={breadcrumbs} className="text-[10px]" />

      {product.brand && (
        <Link
          href={`/collections/all?brand=${product.brand.slug}`}
          className="link-underline mt-4 inline-block text-xs uppercase tracking-[0.2em] text-gold-500"
        >
          {product.brand.name}
        </Link>
      )}

      <h1 className="mt-2 font-serif text-3xl font-medium leading-tight text-ink lg:text-4xl">
        {product.name}
      </h1>
      <p className="mt-2 text-xs text-muted">SKU: {selectedVariant?.sku || product.sku}</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Price price={price} comparePrice={product.comparePrice} className="text-xl" />
        {soldOut && <Badge tone="soldout">Sold out</Badge>}
      </div>

      {shortDescription && (
        <p className="mt-4 text-sm leading-relaxed text-muted">{shortDescription}</p>
      )}

      {hasVariants && (
        <div className="mt-6">
          <VariantPicker
            variants={product.variants}
            colors={product.colors}
            selectedId={selectedVariant?.id ?? null}
            onSelect={setVariantId}
          />
        </div>
      )}

      {maxQty > 0 && maxQty < 5 && (
        <p className="mt-4 text-xs text-gold-500">Only {maxQty} left in stock</p>
      )}

      <div className="mt-6">
        <AddToCartPanel
          key={selectedVariant?.id ?? "product"}
          productId={product.id}
          variantId={selectedVariant?.id ?? null}
          slug={product.slug}
          name={product.name}
          variantName={selectedVariant?.name ?? null}
          sku={selectedVariant?.sku || product.sku}
          image={selectedVariant?.image || product.images[0] || ""}
          price={price}
          maxQty={maxQty}
          soldOut={soldOut || maxQty <= 0}
        />
      </div>

      {/* Trust line */}
      <ul
        className={cn(
          "mt-8 grid grid-cols-1 gap-4 border-y border-line py-5 sm:grid-cols-3",
          !settings.payment.cod.enabled && "sm:grid-cols-2"
        )}
      >
        {settings.payment.cod.enabled && (
          <li className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
            <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" aria-hidden />
            <span>
              <span className="block text-[11px] uppercase tracking-[0.16em] text-ink">
                Cash on Delivery
              </span>
              {settings.payment.cod.note}
            </span>
          </li>
        )}
        <li className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" aria-hidden />
          <span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-ink">
              Fast Delivery
            </span>
            {settings.shipping.deliveryNoteInside} (Dhaka) · {settings.shipping.deliveryNoteOutside}{" "}
            (outside)
          </span>
        </li>
        <li className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" aria-hidden />
          <span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-ink">
              7-Day Returns
            </span>
            Easy returns on unused items
          </span>
        </li>
      </ul>

      {/* Accordions */}
      <div className="mt-2 border-t border-line">
        <Accordion title="Full Description">
          {product.description ? (
            <div className="space-y-3 text-sm leading-relaxed text-muted">
              {product.description
                .split("\n")
                .filter((line) => line.trim())
                .map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No description available.</p>
          )}
        </Accordion>

        {product.specs.length > 0 && (
          <Accordion title="Specifications">
            <dl className="space-y-2.5 text-sm">
              {product.specs.map((spec, i) => (
                <div
                  key={i}
                  className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line pb-2.5 last:border-0 last:pb-0"
                >
                  <dt className="w-32 shrink-0 text-xs uppercase tracking-[0.14em] text-muted">
                    {spec.label}
                  </dt>
                  <dd className="text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </Accordion>
        )}

        <Accordion title="Delivery &amp; Returns">
          <div className="space-y-2 text-sm leading-relaxed text-muted">
            <p>
              Inside Dhaka: {formatBDT(settings.shipping.insideDhaka)} —{" "}
              {settings.shipping.deliveryNoteInside.toLowerCase()}.
            </p>
            <p>
              Outside Dhaka: {formatBDT(settings.shipping.outsideDhaka)} —{" "}
              {settings.shipping.deliveryNoteOutside.toLowerCase()}.
            </p>
            {settings.shipping.freeShippingOver != null && (
              <p>Free delivery on orders over {formatBDT(settings.shipping.freeShippingOver)}.</p>
            )}
            {settings.payment.cod.enabled && <p>{settings.payment.cod.note}.</p>}
            <p>Easy returns within 7 days of delivery for unused items in original packaging.</p>
            <Link
              href="/pages/shipping-and-delivery"
              className="link-underline mt-2 inline-block text-xs uppercase tracking-[0.18em] text-ink"
            >
              Full shipping &amp; returns policy
            </Link>
          </div>
        </Accordion>
      </div>
    </div>
  );
}
