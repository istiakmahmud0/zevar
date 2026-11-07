import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getCategoryBySlug, getCategoryTree, getCollectionBySlug } from "@/lib/queries";
import { CollectionView } from "@/components/plp/collection-view";
import { loadListing } from "@/components/plp/server";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type ResolvedSlug =
  | { kind: "all" }
  | { kind: "category"; category: NonNullable<Awaited<ReturnType<typeof getCategoryBySlug>>> }
  | { kind: "collection"; collection: NonNullable<Awaited<ReturnType<typeof getCollectionBySlug>>> };

/** category takes precedence over collection when slugs collide */
const resolveSlug = cache(async (slug: string): Promise<ResolvedSlug | null> => {
  if (slug === "all") return { kind: "all" };
  const category = await getCategoryBySlug(slug);
  if (category) return { kind: "category", category };
  const collection = await getCollectionBySlug(slug);
  if (collection) return { kind: "collection", collection };
  return null;
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveSlug(slug);
  if (!resolved) return {};

  const title =
    resolved.kind === "all"
      ? "Shop All Products"
      : resolved.kind === "category"
        ? resolved.category.name
        : resolved.collection.title;
  const description =
    resolved.kind === "all"
      ? "Browse the full Zevar by Zahid range — premium bags, watches and girls’ ornaments with cash on delivery across Bangladesh."
      : resolved.kind === "category"
        ? (resolved.category.description ?? `Shop ${title} at Zevar by Zahid.`)
        : (resolved.collection.description ?? `Shop the ${title} collection at Zevar by Zahid.`);

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/collections/${slug}` },
    openGraph: { title, description, type: "website" },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const resolved = await resolveSlug(slug);

  if (
    !resolved ||
    (resolved.kind === "category" && !resolved.category.isActive) ||
    (resolved.kind === "collection" && !resolved.collection.isActive)
  ) {
    notFound();
  }

  let title: string;
  let breadcrumbs: { label: string; href?: string }[];
  let activeCategorySlug: string | undefined;
  let categorySlug: string | undefined;
  let collectionSlug: string | undefined;

  if (resolved.kind === "category") {
    const category = resolved.category;
    title = category.name;
    activeCategorySlug = category.slug;
    categorySlug = category.slug;
    breadcrumbs = [{ label: category.name }];
    if (category.parentId != null) {
      // find the parent in the tree for Home / Parent / Child breadcrumbs
      const tree = await getCategoryTree();
      const parent = tree
        .flatMap((top) => [top, ...top.children])
        .find((c) => c.id === category.parentId);
      if (parent) {
        breadcrumbs = [{ label: parent.name, href: `/collections/${parent.slug}` }, { label: category.name }];
      }
    }
  } else if (resolved.kind === "collection") {
    title = resolved.collection.title;
    collectionSlug = slug;
    breadcrumbs = [{ label: resolved.collection.title }];
  } else {
    title = "Shop All Products";
    breadcrumbs = [{ label: "All Products" }];
  }

  // "q" narrows the listing (e.g. header search submits to /collections/all?q=…)
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() || undefined;

  const { view } = await loadListing({
    basePath: `/collections/${slug}`,
    rawSearchParams: sp,
    title,
    breadcrumbs,
    activeCategorySlug,
    categorySlug,
    collectionSlug,
    search: q,
  });

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      ...view.breadcrumbs.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: crumb.label,
        item: crumb.href ? `${siteUrl}${crumb.href}` : `${siteUrl}/collections/${slug}`,
      })),
    ],
  };

  return (
    <>
      <CollectionView {...view} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
    </>
  );
}
