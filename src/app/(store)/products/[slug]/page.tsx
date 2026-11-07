import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getProductBySlug, getRelatedProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Gallery } from "@/components/pdp/gallery";
import { ProductInfo } from "@/components/pdp/product-info";

type Params = Promise<{ slug: string }>;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function absoluteUrl(url: string): string {
  return url.startsWith("http") ? url : `${siteUrl}${url}`;
}

/**
 * The root layout title template already appends "| Zevar by Zahid" — strip a
 * stale site-name suffix from stored SEO titles so it is never doubled
 * (e.g. seeded rows like "Cascade Bangle Set | Zevar by Zahid").
 */
function bareTitle(raw: string): string {
  const stripped = raw.replace(/\s*\|\s*Zevar by Zahid\s*$/i, "").trim();
  return stripped || raw;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const title = bareTitle(product.seoTitle || product.name);
  const description =
    product.seoDescription ||
    product.description ||
    `${product.name} — available now at Zevar by Zahid with cash on delivery across Bangladesh.`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/products/${slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      ...(product.images.length > 0 ? { images: [{ url: product.images[0] }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  // stock/price must reflect the current request
  await connection();

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, settings] = await Promise.all([
    getRelatedProducts({ id: product.id, categoryId: product.categoryId }, 8),
    getSettings(),
  ]);

  const totalStock =
    product.variants.length > 1
      ? product.variants.reduce((n, v) => n + v.stock, 0)
      : product.stock;

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: product.images.map(absoluteUrl),
    sku: product.sku,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "BDT",
      price: product.price,
      availability:
        totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  const crumbItems = product.category
    ? [
        { name: product.category.name, item: `${siteUrl}/collections/${product.category.slug}` },
        { name: product.name, item: `${siteUrl}/products/${product.slug}` },
      ]
    : [{ name: product.name, item: `${siteUrl}/products/${product.slug}` }];

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      ...crumbItems.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: crumb.name,
        item: crumb.item,
      })),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div className="container-x pb-16 pt-8 lg:pb-24">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          <Gallery images={product.images} alt={product.name} />
          <ProductInfo product={product} settings={settings} />
        </div>
      </div>

      {related.length > 0 && (
        <ProductCarousel
          className="pt-4 pb-16 lg:pb-24"
          items={related}
          title="You May Also Like"
          viewAllHref={
            product.category ? `/collections/${product.category.slug}` : "/collections/all"
          }
        />
      )}
    </>
  );
}
