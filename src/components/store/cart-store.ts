"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productId: number;
  variantId: number | null;
  slug: string;
  name: string;
  variantName: string | null;
  sku: string;
  image: string;
  /** effective unit price (variant override ?? product price), whole BDT */
  price: number;
  qty: number;
  /** stock available */
  maxQty: number;
}

interface CartState {
  items: CartItem[];
  /** cart drawer open state (never persisted) */
  isOpen: boolean;
  open: () => void;
  close: () => void;
  /** merges same productId+variantId, clamping qty to maxQty */
  addItem: (item: CartItem, qty?: number) => void;
  updateQty: (productId: number, variantId: number | null, qty: number) => void;
  removeItem: (productId: number, variantId: number | null) => void;
  clear: () => void;
}

const isSameLine = (
  item: Pick<CartItem, "productId" | "variantId">,
  productId: number,
  variantId: number | null
) => item.productId === productId && item.variantId === variantId;

const clampQty = (qty: number, maxQty: number) => Math.max(1, Math.min(qty, Math.max(1, maxQty)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      addItem: (item, qty) =>
        set((state) => {
          // omitted qty falls back to the item's own qty (callers like the PDP
          // panel and quick view pass a full line including the stepper count)
          const addQty = qty ?? item.qty ?? 1;
          const existing = state.items.find((i) =>
            isSameLine(i, item.productId, item.variantId)
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                isSameLine(i, item.productId, item.variantId)
                  ? { ...i, qty: clampQty(i.qty + addQty, i.maxQty) }
                  : i
              ),
            };
          }
          return { items: [...state.items, { ...item, qty: clampQty(addQty, item.maxQty) }] };
        }),
      updateQty: (productId, variantId, qty) =>
        set((state) => ({
          items: state.items.map((i) =>
            isSameLine(i, productId, variantId) ? { ...i, qty: clampQty(qty, i.maxQty) } : i
          ),
        })),
      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter((i) => !isSameLine(i, productId, variantId)),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "zevar-cart",
      version: 1,
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export const useCartCount = () => useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));

export const useCartSubtotal = () =>
  useCart((s) => s.items.reduce((n, i) => n + i.price * i.qty, 0));
