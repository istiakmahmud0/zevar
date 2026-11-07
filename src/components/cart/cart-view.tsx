"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Heart, Search, ShoppingBag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCart, type CartItem } from "@/components/store/cart-store";
import { EmptyState } from "@/components/ui/empty-state";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import type { ShippingSettings } from "@/lib/settings";
import { formatBDT } from "@/lib/utils";

const EMPTY_ITEMS: CartItem[] = [];

/**
 * SSR-safe cart read (reuses the useSyncExternalStore pattern from
 * wishlist-store's useWishlistHas): the server snapshot is always empty, the
 * persisted store syncs in right after hydration. `mounted` lets callers
 * distinguish "not hydrated yet" from "cart is empty".
 */
export function useCartItems() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const items = useSyncExternalStore(
    useCart.subscribe,
    () => useCart.getState().items,
    () => EMPTY_ITEMS
  );
  return { items, mounted };
}

const solidButtonLink =
  "inline-flex items-center justify-center gap-2 rounded-none uppercase tracking-[0.18em] font-medium transition-colors bg-emerald-900 text-white hover:bg-emerald-800 px-8 py-4 text-[13px]";

export function CartView({ shipping }: { shipping: ShippingSettings }) {
  const { items, mounted } = useCartItems();
  const updateQty = useCart((s) => s.updateQty);
  const removeItem = useCart((s) => s.removeItem);

  if (!mounted) return <CartSkeleton />;

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const count = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="container-x section-y">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-500">Your selection</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">Shopping Cart</h1>
        <p className="mt-2 text-sm text-muted">
          {count} {count === 1 ? "piece" : "pieces"} reserved for you
        </p>
      </header>

      {items.length === 0 ? (
        <div className="mt-6 border-t border-line pt-4">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Explore our latest bags, watches and girls' ornaments — new pieces arrive every week."
            action={
              <Link href="/collections/all" className={solidButtonLink}>
                Browse the collection
              </Link>
            }
          />
          <div className="flex flex-wrap items-center justify-center gap-6 pb-8 text-xs uppercase tracking-[0.18em] text-muted">
            <Link href="/collections/all" className="link-underline hover:text-ink">
              Shop all
            </Link>
            <Link href="/search" className="inline-flex items-center gap-1.5 hover:text-ink">
              <Search className="h-3.5 w-3.5" aria-hidden /> Search
            </Link>
            <Link href="/wishlist" className="inline-flex items-center gap-1.5 hover:text-ink">
              <Heart className="h-3.5 w-3.5" aria-hidden /> Wishlist
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
          <ul className="divide-y divide-line" aria-label="Cart items">
            {items.map((item) => (
              <li
                key={`${item.productId}-${item.variantId ?? "base"}`}
                className="flex gap-4 py-6 first:pt-0 sm:gap-6"
              >
                <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-cream sm:w-24">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row">
                  <div>
                    <h2 className="text-sm font-medium leading-snug text-ink">
                      <Link href={`/products/${item.slug}`} className="link-underline">
                        {item.name}
                      </Link>
                    </h2>
                    {item.variantName && (
                      <p className="mt-1 text-xs text-muted">{item.variantName}</p>
                    )}
                    <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                      SKU: {item.sku}
                    </p>
                    <div className="mt-4">
                      <QuantityStepper
                        value={item.qty}
                        max={item.maxQty}
                        onChange={(qty) => updateQty(item.productId, item.variantId, qty)}
                      />
                      {item.qty >= item.maxQty && (
                        <p className="mt-1 text-[11px] text-muted">
                          Only {item.maxQty} available
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
                    <p className="text-sm font-medium text-ink">
                      {formatBDT(item.price * item.qty)}
                    </p>
                    <p className="text-xs text-muted">{formatBDT(item.price)} each</p>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(item.productId, item.variantId);
                        toast.success("Removed from cart", { description: item.name });
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="h-fit border border-line bg-cream/60 p-6 sm:p-8 lg:sticky lg:top-28">
            <h2 className="font-serif text-2xl font-medium text-ink">Order Summary</h2>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">
                  Subtotal ({count} {count === 1 ? "item" : "items"})
                </dt>
                <dd className="font-medium text-ink">{formatBDT(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="text-muted">Calculated at checkout</dd>
              </div>
            </dl>

            {shipping.freeShippingOver != null && (
              <p className="mt-4 flex items-start gap-2 border border-line bg-white px-4 py-3 text-xs leading-relaxed text-muted">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" aria-hidden />
                {subtotal >= shipping.freeShippingOver ? (
                  <span className="text-emerald-900">
                    You have unlocked free delivery on this order.
                  </span>
                ) : (
                  <span>
                    Add {formatBDT(shipping.freeShippingOver - subtotal)} more to unlock free
                    delivery.
                  </span>
                )}
              </p>
            )}

            <Link href="/checkout" className={`${solidButtonLink} mt-6 w-full`}>
              Proceed to Checkout
            </Link>
            <Link
              href="/collections/all"
              className="link-underline mt-4 block text-center text-xs uppercase tracking-[0.18em] text-ink"
            >
              Continue shopping
            </Link>
            <p className="mt-6 text-center text-[11px] uppercase tracking-[0.14em] text-muted">
              Cash on Delivery · bKash · Nagad
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="container-x section-y" aria-hidden>
      <div className="h-3 w-24 bg-cream" />
      <div className="mt-4 h-10 w-64 bg-cream" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="divide-y divide-line">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-6 py-6">
              <div className="aspect-[4/5] w-24 shrink-0 animate-pulse bg-cream" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-4 w-2/3 animate-pulse bg-cream" />
                <div className="h-3 w-1/3 animate-pulse bg-cream" />
                <div className="h-10 w-32 animate-pulse bg-cream" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-80 animate-pulse border border-line bg-cream/60" />
      </div>
    </div>
  );
}
