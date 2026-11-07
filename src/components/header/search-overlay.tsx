"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { formatBDT } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { TopCategory } from "./header";
import { useDialog, usePresence } from "./use-dialog";

interface SearchResultItem {
  name: string;
  slug: string;
  price: number;
  image: string | null;
}

export interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  categories: TopCategory[];
}

const DEBOUNCE_MS = 250;

/** Full-screen search sheet with debounced live results from /api/search. */
export function SearchOverlay({ open, onClose, categories }: SearchOverlayProps) {
  const router = useRouter();
  const { mounted, visible } = usePresence(open, 200);
  const panelRef = useDialog(open, onClose);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  // reset + autofocus whenever the sheet opens (deferred out of the effect body)
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      setQuery("");
      setResults(null);
      setLoading(false);
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  // debounced search (min 2 chars); display is gated on the query length so
  // stale results never show and the effect body stays setState-free
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : { items: [] }))
        .then((data: { items?: SearchResultItem[] }) => setResults(data.items ?? []))
        .catch(() => {
          /* aborted or network error — leave current results */
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!mounted) return null;

  const q = query.trim();
  const hasQuery = open && q.length >= 2;
  const showPopular = !hasQuery;

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
      className={cn(
        "fixed inset-0 z-[80] overflow-y-auto bg-white transition-opacity duration-200",
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <div className="container-x mx-auto max-w-3xl px-4 pb-20 pt-14 sm:pt-20">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (!q) return;
            onClose();
            router.push(`/collections/all?q=${encodeURIComponent(q)}`);
          }}
        >
          <div className="flex items-center gap-4 border-b-2 border-ink pb-3">
            <Search className="h-6 w-6 shrink-0 text-muted" aria-hidden />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search bags, watches, ornaments…"
              aria-label="Search products"
              autoComplete="off"
              enterKeyHint="search"
              className="w-full bg-transparent font-serif text-2xl text-ink placeholder:text-muted/50 focus:outline-none sm:text-3xl"
            />
            {loading && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted" aria-hidden />}
          </div>
        </form>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="absolute right-4 top-4 p-2 text-ink transition-colors hover:text-emerald-900 sm:right-8 sm:top-6"
        >
          <X className="h-6 w-6" aria-hidden />
        </button>

        {results !== null && hasQuery && (
          <div className="mt-8">
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted">
              {results.length > 0
                ? `${results.length} result${results.length > 1 ? "s" : ""} for “${q}”`
                : `No results for “${q}”`}
            </p>

            {results.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {results.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/products/${item.slug}`} onClick={onClose} className="group flex items-center gap-4 py-3">
                      <span className="relative block h-[70px] w-14 shrink-0 overflow-hidden bg-cream">
                        {item.image && (
                          <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink transition-colors group-hover:text-emerald-900">
                          {item.name}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted">{formatBDT(item.price)}</span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-ink"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              !loading && (
                <p className="mt-4 text-sm text-muted">
                  Try a different keyword, or browse the collections below.
                </p>
              )
            )}
          </div>
        )}

        {showPopular && (
          <div className="mt-12">
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted">Popular categories</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {categories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  href={`/collections/${category.slug}`}
                  onClick={onClose}
                  className="border border-line px-4 py-2 text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
                >
                  {category.name}
                </Link>
              ))}
              <Link
                href="/collections/all"
                onClick={onClose}
                className="border border-line px-4 py-2 text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
              >
                Shop all
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
