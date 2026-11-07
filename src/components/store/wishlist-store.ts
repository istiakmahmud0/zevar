"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WishlistState {
  ids: number[];
  toggle: (id: number) => void;
  has: (id: number) => boolean;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) =>
        set((state) => ({
          ids: state.ids.includes(id)
            ? state.ids.filter((x) => x !== id)
            : [...state.ids, id],
        })),
      has: (id) => get().ids.includes(id),
    }),
    {
      name: "zevar-wishlist",
      version: 1,
    }
  )
);

/**
 * Hydration-safe per-product membership: the server snapshot is always false,
 * so SSR markup matches the first client render, then the real (possibly
 * persisted) state syncs in via useSyncExternalStore.
 */
export function useWishlistHas(id: number): boolean {
  return useSyncExternalStore(
    useWishlist.subscribe,
    () => useWishlist.getState().ids.includes(id),
    () => false
  );
}
