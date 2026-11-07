import type { Brand, Collection, HeroSlide, HomepageSection } from "@/db/schema";
import { ProductTabsCarousel } from "@/components/product/product-carousel";
import {
  getAllBrands,
  getCategoryTree,
  getFeaturedCollections,
  getHeroSlides,
  getProductsForSource,
  type ProductCardData,
} from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { BestSellersGrid } from "./best-sellers-grid";
import { BrandsStrip } from "./brands-strip";
import { FeaturedCollections } from "./featured-collections";
import { HeroSlider } from "./hero-slider";
import { NewsletterSection } from "./newsletter-section";
import { NoticeStrip, type NoticeItem } from "./notice-strip";
import { PromoBanners, type PromoBanner } from "./promo-banners";
import { ShowroomBanner } from "./showroom-banner";
import { ShopByCategory, type ShopByCategoryCategory } from "./shop-by-category";
import { TrustBadges } from "./trust-badges";

/* ------------------------- config helpers ------------------------- */

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/* ------------------------- section renderer ------------------------- */

interface TabbedTab {
  label: string;
  items: ProductCardData[];
  viewAllHref?: string;
}

/**
 * Maps one `homepage_sections` row to its section component. Every data
 * fetch is guarded — a section renders nothing when its data is missing
 * or the DB is unreachable (e.g. mid-seed).
 */
export async function HomepageSectionRenderer({ section }: { section: HomepageSection }) {
  const config = asRecord(section.config);
  const title = asString(section.title);
  const subtitle = asString(section.subtitle);

  switch (section.type) {
    case "hero": {
      let slides: HeroSlide[] = [];
      try {
        slides = await getHeroSlides();
      } catch {
        slides = [];
      }
      return <HeroSlider slides={slides} />;
    }

    case "notice": {
      const raw = Array.isArray(config.items) ? config.items : [];
      const items: NoticeItem[] = raw.map((item) => {
        const record = asRecord(item);
        return {
          icon: asString(record.icon),
          title: asString(record.title),
          subtitle: asString(record.subtitle),
        };
      });
      return <NoticeStrip items={items} />;
    }

    case "featured_collections": {
      let collections: Collection[] = [];
      try {
        collections = await getFeaturedCollections();
      } catch {
        collections = [];
      }
      const limit = asNumber(config.limit) ?? 3;
      return (
        <FeaturedCollections
          collections={collections.slice(0, limit)}
          title={title ?? "Featured Collections"}
          subtitle={subtitle}
        />
      );
    }

    case "shop_by_category": {
      let categories: ShopByCategoryCategory[] = [];
      try {
        categories = await getCategoryTree();
      } catch {
        categories = [];
      }
      const limit = asNumber(config.limit) ?? 6;
      return (
        <ShopByCategory
          categories={categories.slice(0, limit)}
          title={title ?? "Shop by Category"}
          subtitle={subtitle}
        />
      );
    }

    case "tabbed_products": {
      const rawTabs = Array.isArray(config.tabs) ? config.tabs : [];
      const tabs: TabbedTab[] = [];
      for (const rawTab of rawTabs) {
        const tab = asRecord(rawTab);
        const label = asString(tab.label);
        const source = asRecord(tab.source);
        const sourceType = asString(source.type);
        if (!label || !sourceType) continue;
        const sourceSlug = asString(source.slug);
        // section-level config.limit is the default; a tab's source.limit can
        // still override per-tab when config.limit is unset
        const limit = asNumber(config.limit) ?? asNumber(source.limit) ?? 12;

        let items: ProductCardData[] = [];
        try {
          items = await getProductsForSource({ type: sourceType, slug: sourceSlug, limit });
        } catch {
          items = [];
        }
        // optional gender facet (e.g. a "Watches" tab for women) applied
        // server-side: keep the tab's gender plus unisex products
        const gender = asString(tab.gender);
        if (gender) {
          items = items.filter((product) => product.gender === gender || product.gender === "unisex");
        }
        if (items.length === 0) continue;
        tabs.push({
          label,
          items,
          viewAllHref: sourceSlug ? `/collections/${sourceSlug}` : undefined,
        });
      }
      if (tabs.length === 0) return null;
      return (
        <ProductTabsCarousel
          eyebrow={asString(config.eyebrow)}
          title={title ?? "New Arrivals"}
          subtitle={subtitle}
          viewAllHref={asString(config.viewAllHref) ?? "/collections/all"}
          tabs={tabs}
        />
      );
    }

    case "product_grid": {
      const source = asRecord(config.source);
      const sourceType = asString(source.type) ?? "bestseller";
      const sourceSlug = asString(source.slug);
      const limit = asNumber(config.limit) ?? asNumber(source.limit) ?? 8;
      let products: ProductCardData[] = [];
      try {
        products = await getProductsForSource({ type: sourceType, slug: sourceSlug, limit });
      } catch {
        products = [];
      }
      return (
        <BestSellersGrid
          products={products}
          title={title ?? "Best Sellers"}
          subtitle={subtitle}
        />
      );
    }

    case "promo_banner": {
      const rawBanners = Array.isArray(config.banners)
        ? config.banners
        : asString(config.image) || asString(config.title)
          ? [config]
          : [];
      const banners: PromoBanner[] = rawBanners.map((raw) => {
        const record = asRecord(raw);
        return {
          image: asString(record.image),
          title: asString(record.title),
          text: asString(record.text),
          ctaLabel: asString(record.ctaLabel),
          ctaUrl: asString(record.ctaUrl),
        };
      });
      return <PromoBanners banners={banners} />;
    }

    case "brands": {
      let brands: Brand[] = [];
      try {
        brands = await getAllBrands();
      } catch {
        brands = [];
      }
      return <BrandsStrip brands={brands} title={title ?? "Our Brands"} subtitle={subtitle} />;
    }

    case "trust_badges": {
      const settings = await getSettings();
      return <TrustBadges badges={settings.trustBadges} />;
    }

    case "newsletter": {
      return <NewsletterSection title={title ?? "Join the Zevar Circle"} subtitle={subtitle} />;
    }

    case "showroom": {
      const settings = await getSettings();
      return (
        <ShowroomBanner
          general={settings.general}
          title={title ?? "Visit the Showroom"}
          hours={asString(config.hours)}
        />
      );
    }

    default:
      return null;
  }
}
