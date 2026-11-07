"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ShoppingBag, Trash2, X } from "lucide-react";
import type { CartItem } from "@/components/store/cart-store";
import { useCart } from "@/components/store/cart-store";
import { EmptyState } from "@/components/ui/empty-state";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cn, formatBDT } from "@/lib/utils";
import { useDialog, usePresence } from "./use-dialog";

const EMPTY_ITEMS: CartItem[] = [];

/**
 * SSR-safe snapshot hooks: the server snapshot is the empty cart, so markup
 * matches the first client render, then the persisted cart syncs in.
 * (Same useSyncExternalStore pattern as useWishlistHas.)
 */
function useCartItems(): CartItem[] {
  return useSyncExternalStore(
    useCart.subscribe,
    () => useCart.getState().items,
    () => EMPTY_ITEMS
  );
}
function useCartSubtotalSSR(): number {
  return useSyncExternalStore(
    useCart.subscribe,
    () => useCart.getState().items.reduce((sum, item) => sum + item.price * item.qty, 0),
    () => 0
  );
}
function useCartCountSSR(): number {
  return useSyncExternalStore(
    useCart.subscribe,
    () => useCart.getState().items.reduce((sum, item) => sum + item.qty, 0),
    () => 0
  );
}

export interface CartDrawerProps {
  /** whole-BDT free shipping threshold from settings; null = disabled */
  freeShippingOver: number | null;
}

/** Right slide-over cart drawer driven by the zustand cart store. */
export function CartDrawer({ freeShippingOver }: CartDrawerProps) {
  const isOpen = useCart((s) => s.isOpen);
  const close = useCart((s) => s.close);
  const updateQty = useCart((s) => s.updateQty);
  const removeItem = useCart((s) => s.removeItem);

  const items = useCartItems();
  const subtotal = useCartSubtotalSSR();
  const count = useCartCountSSR();

  const { mounted, visible } = usePresence(isOpen, 300);
  const panelRef = useDialog(isOpen, close);

  if (!mounted) return null;

  const threshold = freeShippingOver;
  const remaining = threshold != null ? Math.max(0, threshold - subtotal) : null;
  const progress =
    threshold != null && threshold > 0
      ? Math.min(100, Math.round((subtotal / threshold) * 100))
      : null;

  return (
    <div
      className={cn("fixed inset-0 z-[70]", visible ? "" : "pointer-events-none")}
      role="presentation"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={close}
        className={cn(
          "absolute inset-0 h-full w-full cursor-default bg-ink/40 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-xl transition-transform duration-300",
          visible ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-serif text-xl text-ink">
            Your Cart {count > 0 && <span className="text-sm text-muted">({count})</span>}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart"
            className="p-2 text-ink transition-colors hover:text-emerald-900"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-6">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our latest bags, watches and ornaments — handpicked for you."
              action={
                <Link
                  href="/collections/all"
                  onClick={close}
                  className="inline-flex items-center justify-center bg-emerald-900 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
                >
                  Continue shopping
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId ?? "p"}`}
                  className="flex gap-4 py-5"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={close}
                    className="relative block h-24 w-[76px] shrink-0 overflow-hidden bg-cream"
                  >
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="76px"
                        className="object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={close}
                          className="link-underline block truncate text-sm font-medium text-ink"
                        >
                          {item.name}
                        </Link>
                        {item.variantName && (
                          <p className="mt-0.5 truncate text-xs text-muted">{item.variantName}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="p-1.5 text-muted transition-colors hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <QuantityStepper
                        value={item.qty}
                        max={item.maxQty}
                        onChange={(qty) => updateQty(item.productId, item.variantId, qty)}
                      />
                      <p className="text-sm font-medium text-ink">
                        {formatBDT(item.price * item.qty)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line px-6 py-5">
              {threshold != null && progress != null && (
                <div className="mb-4">
                  {remaining != null && remaining > 0 ? (
                    <p className="text-xs text-muted">
                      Add <strong className="font-medium text-ink">{formatBDT(remaining)}</strong>{" "}
                      more to unlock free delivery
                    </p>
                  ) : (
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-emerald-900">
                      You have unlocked free delivery
                    </p>
                  )}
                  <div
                    className="mt-2 h-1 w-full bg-line"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    aria-label="Free delivery progress"
                  >
                    <div
                      className={cn(
                        "h-full transition-[width] duration-300",
                        remaining != null && remaining > 0 ? "bg-gold-500" : "bg-emerald-900"
                      )}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.22em] text-muted">Subtotal</span>
                <span className="font-serif text-xl text-ink">{formatBDT(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Shipping &amp; taxes calculated at checkout.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link
                  href="/cart"
                  onClick={close}
                  className="inline-flex items-center justify-center border border-ink px-4 py-3 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
                >
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  onClick={close}
                  className="inline-flex items-center justify-center bg-emerald-900 px-4 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
                >
                  Checkout
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
