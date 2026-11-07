import type { Metadata } from "next";
import { CollectionView } from "@/components/plp/collection-view";
import { loadListing } from "@/components/plp/server";
import type { RawSearchParams } from "@/components/plp/filters";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function firstParam(v: string | string[] | undefined): string {
  const value = Array.isArray(v) ? v[0] : v;
  return (value ?? "").trim();
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams;
  const q = firstParam(sp.q);
  return {
    title: q ? `Search results for “${q}”` : "Search",
    description: q
      ? `Products matching “${q}” at Zevar by Zahid.`
      : "Search premium bags, watches and girls’ ornaments at Zevar by Zahid.",
    robots: { index: false, follow: true },
    alternates: { canonical: `${siteUrl}/search` },
  };
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp: RawSearchParams = await searchParams;
  const q = firstParam(sp.q);
  const title = q ? `Search results for “${q}”` : "Search";

  const { view } = await loadListing({
    basePath: "/search",
    rawSearchParams: sp,
    title,
    breadcrumbs: [{ label: "Search" }],
    search: q || undefined,
    emptyListing: !q,
    emptyTitle: q ? `No results for “${q}”` : "Search Zevar by Zahid",
    emptyDescription: q
      ? "Try different keywords, check your spelling, or browse our collections from the menu."
      : "Type in the search bar to find products, or browse all products to explore the full range.",
  });

  return <CollectionView {...view} />;
}
