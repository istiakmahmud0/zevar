"use client";

import Link from "next/link";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import type { Category, MegaMenuData } from "@/lib/queries";
import { useCart } from "@/components/store/cart-store";
import { useWishlist } from "@/components/store/wishlist-store";
import { MegaMenu } from "./mega-menu";
import { SearchOverlay } from "./search-overlay";
import { MobileNav } from "./mobile-nav";

export type TopCategory = Category & { children: Category[] };

/**
 * SSR-safe count selectors (server snapshot = 0, persisted cart/wishlist
 * sync in after hydration — same pattern as useWishlistHas).
 */
function useCartCountSSR(): number {
  return useSyncExternalStore(
    useCart.subscribe,
    () => useCart.getState().items.reduce((sum, item) => sum + item.qty, 0),
    () => 0
  );
}
function useWishlistCountSSR(): number {
  return useSyncExternalStore(
    useWishlist.subscribe,
    () => useWishlist.getState().ids.length,
    () => 0
  );
}

export interface HeaderProps {
  menu: MegaMenuData;
  categories: TopCategory[];
}

/** Sticky wordmark header with mega-menu nav, search, and icon actions. */
export function Header({ menu, categories }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const openCart = useCart((s) => s.open);
  const cartCount = useCartCountSSR();
  const wishlistCount = useWishlistCountSSR();

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeNav = useCallback(() => setNavOpen(false), []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="container-x grid h-20 grid-cols-[1fr_auto_1fr] items-center">
          {/* left: hamburger (mobile) + wordmark */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open menu"
              className="-ml-2 p-2 text-ink transition-colors hover:text-emerald-900 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <Link
              href="/"
              aria-label="Zevar by Zahid — home"
              className="group inline-flex flex-col leading-none"
            >
              <span className="font-serif text-2xl tracking-[0.35em] text-ink">ZEVAR</span>
              <span className="mt-1 text-[9px] tracking-[0.5em] text-gold-500">BY ZAHID</span>
            </Link>
          </div>

          {/* center: main nav (desktop) */}
          <nav
            aria-label="Main menu"
            className="hidden items-center gap-7 text-[13px] uppercase tracking-[0.18em] lg:flex"
          >
            {menu.length > 0
              ? menu.map((item) => (
                  <MegaMenu
                    key={item.id}
                    item={item}
                    isOpen={openMenuId === item.id}
                    onOpen={() => setOpenMenuId(item.id)}
                    onClose={() =>
                      setOpenMenuId((current) => (current === item.id ? null : current))
                    }
                  />
                ))
              : categories.length > 0
                ? categories.slice(0, 6).map((category) => (
                    <Link
                      key={category.id}
                      href={`/collections/${category.slug}`}
                      className="link-underline py-2 text-ink transition-colors hover:text-emerald-900"
                    >
                      {category.name}
                    </Link>
                  ))
                : (
                  <>
                    <Link
                      href="/collections/all"
                      className="link-underline py-2 text-ink transition-colors hover:text-emerald-900"
                    >
                      Shop
                    </Link>
                    <Link
                      href="/contact"
                      className="link-underline py-2 text-ink transition-colors hover:text-emerald-900"
                    >
                      Contact
                    </Link>
                  </>
                )}
          </nav>

          {/* right: icon actions */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="p-2 text-ink transition-colors hover:text-emerald-900"
            >
              <Search className="h-5 w-5" aria-hidden />
            </button>
            <Link
              href="/account"
              aria-label="Account"
              className="hidden p-2 text-ink transition-colors hover:text-emerald-900 sm:block"
            >
              <User className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              href="/wishlist"
              aria-label={wishlistCount > 0 ? `Wishlist, ${wishlistCount} items` : "Wishlist"}
              className="relative p-2 text-ink transition-colors hover:text-emerald-900"
            >
              <Heart className="h-5 w-5" aria-hidden />
              {wishlistCount > 0 && <CountBadge value={wishlistCount} />}
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : "Open cart"}
              className="relative p-2 text-ink transition-colors hover:text-emerald-900"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden />
              {cartCount > 0 && <CountBadge value={cartCount} />}
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={closeSearch} categories={categories} />
      <MobileNav
        open={navOpen}
        onClose={closeNav}
        onOpenSearch={() => {
          setNavOpen(false);
          setSearchOpen(true);
        }}
        menu={menu}
        categories={categories}
      />
    </>
  );
}

function CountBadge({ value }: { value: number }) {
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-semibold leading-none text-ink">
      {value > 9 ? "9+" : value}
    </span>
  );
}
