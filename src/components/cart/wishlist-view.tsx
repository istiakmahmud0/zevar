"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { useWishlist } from "@/components/store/wishlist-store";
import { ProductCard } from "@/components/product/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ProductCardData } from "@/lib/queries";

const EMPTY_IDS: number[] = [];

const solidButtonLink =
  "inline-flex items-center justify-center gap-2 rounded-none uppercase tracking-[0.18em] font-medium transition-colors bg-emerald-900 text-white hover:bg-emerald-800 px-8 py-4 text-[13px]";

export function WishlistView() {
  const [mounted, setMounted] = useState(false);
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // SSR-safe wishlist ids (server snapshot is always empty)
  const ids = useSyncExternalStore(
    useWishlist.subscribe,
    () => useWishlist.getState().ids,
    () => EMPTY_IDS
  );

  const idsKey = useMemo(() => ids.join(","), [ids]);

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      if (ids.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsKey.split(",").map(Number) }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = (await res.json()) as { products: ProductCardData[] };
        if (!cancelled) {
          setProducts(data.products ?? []);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, idsKey]);

  if (!mounted) {
    return (
      <div className="container-x section-y" aria-hidden>
        <div className="h-3 w-24 bg-cream" />
        <div className="mt-4 h-10 w-56 bg-cream" />
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[4/5] animate-pulse bg-cream" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container-x section-y">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-500">Saved for later</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">Wishlist</h1>
        <p className="mt-2 text-sm text-muted">
          {ids.length === 0
            ? "Pieces you love will wait for you here."
            : `${ids.length} ${ids.length === 1 ? "piece" : "pieces"} saved`}
        </p>
      </header>

      <div className="mt-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/5] animate-pulse bg-cream" />
            ))}
          </div>
        ) : ids.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart on any piece to save it here and find it easily later."
            action={
              <Link href="/collections/all" className={solidButtonLink}>
                Discover the collection
              </Link>
            }
          />
        ) : failed ? (
          <div role="status" className="py-12 text-center">
            <p className="text-sm text-muted">
              We could not load your wishlist just now. Please try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="link-underline mt-4 text-xs uppercase tracking-[0.18em] text-ink"
            >
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Saved pieces are no longer available"
            description="The pieces you saved have sold out or been removed. Explore what is new."
            action={
              <Link href="/collections/all" className={solidButtonLink}>
                Browse new arrivals
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
