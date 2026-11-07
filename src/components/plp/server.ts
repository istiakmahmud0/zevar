import "server-only";

import { redirect } from "next/navigation";
import { getAllColors, getCategoryTree, getPriceBounds } from "@/lib/queries";
import {
  PER_PAGE,
  parsePlpFilters,
  plpBuildUrl,
  type CategoryLite,
  type ColorLite,
  type RawSearchParams,
} from "./filters";
import type { CollectionViewProps } from "./collection-view";
import { getBrandNameBySlug, listProductsLocal } from "./list";

export interface LoadListingArgs {
  /** current listing URL, e.g. "/collections/bags" or "/search" */
  basePath: string;
  rawSearchParams: RawSearchParams;
  title: string;
  breadcrumbs: { label: string; href?: string }[];
  /** set when the listing is a category page (drives filter-panel tree state) */
  activeCategorySlug?: string;
  categorySlug?: string;
  collectionSlug?: string;
  /** search query ("q" param) preserved across filter mutations */
  search?: string;
  /** skip the DB listing entirely (e.g. search page with empty q) */
  emptyListing?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Assembles every serializable prop CollectionView needs: the filtered page of
 * products, facet data (category tree, colors, price bounds), applied filter
 * state and the resolved brand name.
 */
export async function loadListing(args: LoadListingArgs): Promise<{ view: CollectionViewProps }> {
  const filters = parsePlpFilters(args.rawSearchParams);

  const [result, categoryTree, allColors, priceBounds, brandName] = await Promise.all([
    args.emptyListing
      ? Promise.resolve({ items: [], total: 0, page: 1, perPage: PER_PAGE, totalPages: 1 })
      : listProductsLocal({
          categorySlug: args.categorySlug,
          collectionSlug: args.collectionSlug,
          search: args.search,
          minPrice: filters.minPrice ?? undefined,
          maxPrice: filters.maxPrice ?? undefined,
          colorSlugs: filters.colors.length ? filters.colors : undefined,
          genders: filters.genders.length ? filters.genders : undefined,
          availability: filters.availability ?? undefined,
          sort: filters.sort,
          page: filters.page,
          perPage: PER_PAGE,
          brandSlug: filters.brandSlug ?? undefined,
        }),
    getCategoryTree(),
    getAllColors(),
    getPriceBounds(),
    filters.brandSlug ? getBrandNameBySlug(filters.brandSlug) : Promise.resolve(null),
  ]);

  // out-of-range page (e.g. stale ?page=99 after filters narrowed results)
  if (result.total > 0 && filters.page > result.totalPages) {
    redirect(plpBuildUrl(args.basePath, { ...filters, page: result.totalPages }, args.search));
  }

  const tree: CategoryLite[] = categoryTree.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    children: t.children.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
  }));

  const colors: ColorLite[] = allColors.map((c) => ({ name: c.name, slug: c.slug, hex: c.hex }));

  const view: CollectionViewProps = {
    basePath: args.basePath,
    title: args.title,
    breadcrumbs: args.breadcrumbs,
    items: result.items,
    total: result.total,
    page: result.page,
    perPage: result.perPage,
    totalPages: result.totalPages,
    filters,
    search: args.search,
    categoryTree: tree,
    activeCategorySlug: args.activeCategorySlug,
    colors,
    priceBounds,
    brandName,
    emptyTitle: args.emptyTitle,
    emptyDescription: args.emptyDescription,
  };
  return { view };
}
