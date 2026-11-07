import { formatBDT } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Shared PLP filter state (URL searchParams driven)                   */
/* ------------------------------------------------------------------ */

export const GENDER_OPTIONS = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "girls", label: "Girls" },
  { value: "unisex", label: "Unisex" },
] as const;

export const GENDER_VALUES: readonly string[] = GENDER_OPTIONS.map((g) => g.value);

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "best-selling", label: "Best selling" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "az", label: "Alphabetically: A–Z" },
  { value: "za", label: "Alphabetically: Z–A" },
] as const;

export type PlpSort = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: PlpSort = "featured";

export const PER_PAGE = 24;

export interface PlpFilterState {
  minPrice: number | null;
  maxPrice: number | null;
  /** color slugs */
  colors: string[];
  /** gender enum values */
  genders: string[];
  availability: "in" | "out" | null;
  brandSlug: string | null;
  sort: PlpSort;
  page: number;
}

export const EMPTY_PLP_FILTERS: PlpFilterState = {
  minPrice: null,
  maxPrice: null,
  colors: [],
  genders: [],
  availability: null,
  brandSlug: null,
  sort: DEFAULT_SORT,
  page: 1,
};

/* Lite facet shapes passed down to client components */
export interface CategoryLite {
  id: number;
  name: string;
  slug: string;
  children: { id: number; name: string; slug: string }[];
}

export interface ColorLite {
  name: string;
  slug: string;
  hex: string;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstParam(sp: RawSearchParams, key: string): string | undefined {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}

function csvParam(sp: RawSearchParams, key: string): string[] {
  const v = firstParam(sp, key);
  if (!v) return [];
  const seen = new Set<string>();
  for (const part of v.split(",")) {
    const s = part.trim();
    if (s) seen.add(s);
  }
  return [...seen];
}

function intParam(sp: RawSearchParams, key: string): number | null {
  const v = firstParam(sp, key);
  if (v == null || v === "") return null;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function parsePlpFilters(sp: RawSearchParams): PlpFilterState {
  const pageRaw = Number.parseInt(firstParam(sp, "page") ?? "", 10);
  const sortRaw = firstParam(sp, "sort");
  const availabilityRaw = firstParam(sp, "availability");
  const brand = firstParam(sp, "brand")?.trim() || null;
  return {
    minPrice: intParam(sp, "min"),
    maxPrice: intParam(sp, "max"),
    colors: csvParam(sp, "colors"),
    genders: csvParam(sp, "gender").filter((g) => GENDER_VALUES.includes(g)),
    availability: availabilityRaw === "in" || availabilityRaw === "out" ? availabilityRaw : null,
    brandSlug: brand,
    sort: SORT_OPTIONS.some((o) => o.value === sortRaw) ? (sortRaw as PlpSort) : DEFAULT_SORT,
    page: Number.isFinite(pageRaw) && pageRaw > 1 ? pageRaw : 1,
  };
}

/** Number of active facet filters (sort & page excluded). */
export function plpActiveFilterCount(f: PlpFilterState): number {
  let n = 0;
  if (f.minPrice != null) n++;
  if (f.maxPrice != null) n++;
  n += f.colors.length;
  n += f.genders.length;
  if (f.availability) n++;
  if (f.brandSlug) n++;
  return n;
}

/** Facet-only equality (ignores sort & page). */
export function plpFiltersEqual(a: PlpFilterState, b: PlpFilterState): boolean {
  return (
    a.minPrice === b.minPrice &&
    a.maxPrice === b.maxPrice &&
    a.colors.join(",") === b.colors.join(",") &&
    a.genders.join(",") === b.genders.join(",") &&
    a.availability === b.availability &&
    a.brandSlug === b.brandSlug
  );
}

/** Serializes filter state to query params (defaults omitted). */
export function plpFiltersToParams(f: PlpFilterState, search?: string): URLSearchParams {
  const p = new URLSearchParams();
  if (search) p.set("q", search);
  if (f.page > 1) p.set("page", String(f.page));
  if (f.sort !== DEFAULT_SORT) p.set("sort", f.sort);
  if (f.minPrice != null) p.set("min", String(f.minPrice));
  if (f.maxPrice != null) p.set("max", String(f.maxPrice));
  if (f.colors.length) p.set("colors", f.colors.join(","));
  if (f.genders.length) p.set("gender", f.genders.join(","));
  if (f.availability) p.set("availability", f.availability);
  if (f.brandSlug) p.set("brand", f.brandSlug);
  return p;
}

export function plpBuildUrl(basePath: string, f: PlpFilterState, search?: string): string {
  const qs = plpFiltersToParams(f, search).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export interface PriceChip {
  label: string;
  min: number | null;
  max: number | null;
}

export const PRICE_CHIPS: PriceChip[] = [
  { label: `Under ${formatBDT(1000)}`, min: null, max: 1000 },
  { label: `${formatBDT(1000)} – ${formatBDT(3000)}`, min: 1000, max: 3000 },
  { label: `Above ${formatBDT(3000)}`, min: 3000, max: null },
];

export function plpPriceChipActive(chip: PriceChip, f: PlpFilterState): boolean {
  return chip.min === f.minPrice && chip.max === f.maxPrice;
}
