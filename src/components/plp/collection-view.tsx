"use client";

import { useRouter } from "next/navigation";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useRef, useState, useTransition, type ReactNode } from "react";
import type { ProductCardData } from "@/lib/queries";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatBDT } from "@/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";
import {
  EMPTY_PLP_FILTERS,
  GENDER_OPTIONS,
  plpActiveFilterCount,
  plpBuildUrl,
  type CategoryLite,
  type ColorLite,
  type PlpFilterState,
} from "./filters";
import { FilterPanel } from "./filter-panel";
import { Pagination } from "./pagination";
import { SortDropdown } from "./sort-dropdown";

export interface CollectionViewProps {
  basePath: string;
  title: string;
  breadcrumbs: { label: string; href?: string }[];
  items: ProductCardData[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  filters: PlpFilterState;
  /** search query, preserved across filter/sort/page mutations */
  search?: string;
  categoryTree: CategoryLite[];
  /** current category slug when the listing is a category page */
  activeCategorySlug?: string;
  colors: ColorLite[];
  priceBounds: { min: number; max: number };
  brandName?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
}

interface RemovableChip {
  key: string;
  aria: string;
  label: ReactNode;
  remove: (f: PlpFilterState) => PlpFilterState;
}

/**
 * Client product-listing view: toolbar (Filter + Sort), removable active-filter
 * chips, responsive card grid, "Showing X–Y of Z" and numbered pagination.
 * Every mutation is a URL searchParams update via router.replace.
 */
export function CollectionView(props: CollectionViewProps) {
  const {
    basePath,
    title,
    breadcrumbs,
    items,
    total,
    page,
    perPage,
    totalPages,
    filters,
    search,
    categoryTree,
    activeCategorySlug,
    colors,
    priceBounds,
    brandName,
    emptyTitle,
    emptyDescription,
  } = props;

  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [panelOpen, setPanelOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  const navigate = useCallback(
    (url: string) => {
      startTransition(() => {
        router.replace(url, { scroll: false });
      });
    },
    [router, startTransition]
  );

  const applyFilters = useCallback(
    // searchParam: omitted → preserve current q; null → drop it
    (next: PlpFilterState, searchParam: string | null | undefined = search) => {
      // any facet/sort mutation resets pagination
      navigate(plpBuildUrl(basePath, { ...next, page: 1 }, searchParam ?? undefined));
    },
    [basePath, navigate, search]
  );

  const clearAll = useCallback(() => {
    applyFilters({ ...EMPTY_PLP_FILTERS, sort: filters.sort });
  }, [applyFilters, filters.sort]);

  const closePanel = useCallback(() => setPanelOpen(false), []);

  /** category links keep current facets and q, but reset pagination */
  const categoryHref = useCallback(
    (slug: string) => plpBuildUrl(`/collections/${slug}`, { ...filters, page: 1 }, search),
    [filters, search]
  );

  const hrefForPage = useCallback(
    (p: number) => plpBuildUrl(basePath, { ...filters, page: p }, search),
    [basePath, filters, search]
  );

  /* removable chips for applied facets */
  const chips: RemovableChip[] = [];
  if (filters.minPrice != null || filters.maxPrice != null) {
    const label =
      filters.minPrice != null && filters.maxPrice != null
        ? `${formatBDT(filters.minPrice)} – ${formatBDT(filters.maxPrice)}`
        : filters.minPrice != null
          ? `From ${formatBDT(filters.minPrice)}`
          : `Up to ${formatBDT(filters.maxPrice as number)}`;
    chips.push({
      key: "price",
      aria: `Price: ${label}`,
      label,
      remove: (f) => ({ ...f, minPrice: null, maxPrice: null }),
    });
  }
  for (const slug of filters.colors) {
    const color = colors.find((c) => c.slug === slug);
    const name = color?.name ?? slug;
    chips.push({
      key: `color-${slug}`,
      aria: `Color: ${name}`,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full border border-line"
            style={{ backgroundColor: color?.hex ?? "#e5e5e5" }}
            aria-hidden
          />
          {name}
        </span>
      ),
      remove: (f) => ({ ...f, colors: f.colors.filter((c) => c !== slug) }),
    });
  }
  for (const g of filters.genders) {
    const label = GENDER_OPTIONS.find((o) => o.value === g)?.label ?? g;
    chips.push({
      key: `gender-${g}`,
      aria: `Gender: ${label}`,
      label,
      remove: (f) => ({ ...f, genders: f.genders.filter((x) => x !== g) }),
    });
  }
  if (filters.availability) {
    const label = filters.availability === "in" ? "In stock" : "Out of stock";
    chips.push({
      key: "availability",
      aria: `Availability: ${label}`,
      label,
      remove: (f) => ({ ...f, availability: null }),
    });
  }
  if (filters.brandSlug) {
    const label = brandName ?? filters.brandSlug;
    chips.push({
      key: "brand",
      aria: `Brand: ${label}`,
      label,
      remove: (f) => ({ ...f, brandSlug: null }),
    });
  }

  const activeCount = plpActiveFilterCount(filters);
  const hasAppliedFilters = activeCount > 0 || Boolean(search);

  const firstShown = total > 0 ? (page - 1) * perPage + 1 : 0;
  const lastShown = Math.min(page * perPage, total);

  return (
    <section className="section-y">
      <div className="container-x">
        <Breadcrumbs items={breadcrumbs} centered />
        <h1 className="mt-4 text-center font-serif text-4xl font-medium text-ink sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-center text-sm text-muted">
          {total} {total === 1 ? "product" : "products"}
        </p>

        {/* Toolbar */}
        <div className="mt-10 flex items-center justify-between gap-4 border-b border-line pb-4">
          <button
            ref={filterButtonRef}
            type="button"
            onClick={() => setPanelOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
            className="flex items-center gap-2 border border-line px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filter
            {activeCount > 0 && (
              <span
                className="bg-gold-500 px-1.5 py-0.5 text-[10px] font-medium leading-none text-ink"
                aria-label={`${activeCount} active filters`}
              >
                {activeCount}
              </span>
            )}
          </button>
          <SortDropdown value={filters.sort} onChange={(sort) => applyFilters({ ...filters, sort })} />
        </div>

        {/* Active filter chips */}
        {(chips.length > 0 || Boolean(search)) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {search && (
              <button
                type="button"
                onClick={() => applyFilters(filters, null)}
                aria-label={`Remove search filter: ${search}`}
                className="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 text-xs text-ink transition-colors hover:border-ink"
              >
                Search: “{search}”
                <X className="h-3 w-3" aria-hidden />
              </button>
            )}
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => applyFilters(chip.remove(filters))}
                aria-label={`Remove filter: ${chip.aria}`}
                className="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 text-xs text-ink transition-colors hover:border-ink"
              >
                {chip.label}
                <X className="h-3 w-3" aria-hidden />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="text-xs uppercase tracking-[0.14em] text-muted underline underline-offset-4 transition-colors hover:text-ink"
            >
              Clear all
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={emptyTitle ?? "No products found"}
            description={
              emptyDescription ?? "Try adjusting or removing some of your filters."
            }
            action={
              hasAppliedFilters ? (
                <Button variant="outline" onClick={clearAll}>
                  Clear all filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div aria-busy={isPending}>
            <div
              className={cn(
                "mt-8 grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity lg:grid-cols-3 xl:grid-cols-4",
                isPending && "opacity-50"
              )}
            >
              {items.map((product, i) => (
                <ProductCard key={product.id} product={product} priority={i < 8} />
              ))}
            </div>

            <div className="mt-12">
              <p className="mb-6 text-center text-xs uppercase tracking-[0.18em] text-muted">
                Showing {firstShown}–{lastShown} of {total} products
              </p>
              <Pagination page={page} totalPages={totalPages} hrefFor={hrefForPage} />
            </div>
          </div>
        )}
      </div>

      <FilterPanel
        open={panelOpen}
        onClose={closePanel}
        applied={filters}
        total={total}
        categoryTree={categoryTree}
        activeCategorySlug={activeCategorySlug}
        colors={colors}
        priceBounds={priceBounds}
        onApply={applyFilters}
        onClearAll={clearAll}
        categoryHref={categoryHref}
        triggerRef={filterButtonRef}
      />
    </section>
  );
}
