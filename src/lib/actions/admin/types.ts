/**
 * Shared client-safe types & enums for the admin dashboard.
 * Pure types + consts only (no server imports) so client components can use them.
 */

export interface ActionState {
  error?: string;
  success?: string;
}

export const EMPTY_ACTION_STATE: ActionState = {};

/* ------------------------------ enums ------------------------------ */

export const GENDERS = ["men", "women", "girls", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["cod", "bkash", "nagad"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const COLLECTION_TYPES = [
  "manual",
  "new",
  "bestseller",
  "featured",
  "category",
  "sale",
] as const;
export type CollectionType = (typeof COLLECTION_TYPES)[number];

export const HOMEPAGE_SECTION_TYPES = [
  "hero",
  "notice",
  "featured_collections",
  "shop_by_category",
  "tabbed_products",
  "product_grid",
  "promo_banner",
  "brands",
  "trust_badges",
  "newsletter",
  "showroom",
] as const;
export type HomepageSectionType = (typeof HOMEPAGE_SECTION_TYPES)[number];

export const NOTICE_ICONS = ["truck", "shield", "headset", "lock"] as const;
export const TRUST_BADGE_ICONS = ["truck", "shield", "headset", "lock"] as const;

/* --------------------------- form payloads --------------------------- */

export interface SpecRow {
  label: string;
  value: string;
}

export interface VariantRow {
  id?: number;
  name: string;
  colorId: number | null;
  size: string;
  sku: string;
  price: number | null;
  stock: number;
  image: string | null;
}

export interface ProductPayload {
  id?: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  categoryId: number | null;
  brandId: number | null;
  gender: Gender;
  price: number;
  comparePrice: number | null;
  stock: number;
  images: string[];
  specs: SpecRow[];
  tags: string[];
  colorIds: number[];
  variants: VariantRow[];
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  seoTitle: string;
  seoDescription: string;
}

export interface CategoryPayload {
  id?: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string;
  image: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface BrandPayload {
  id?: number;
  name: string;
  slug: string;
  description: string;
  logo: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CollectionPayload {
  id?: number;
  title: string;
  slug: string;
  description: string;
  image: string | null;
  type: CollectionType;
  categoryId: number | null;
  limitCount: number;
  sortOrder: number;
  isActive: boolean;
  productIds: number[];
}

export interface HeroSlidePayload {
  id?: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  image: string;
  mobileImage: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsPagePayload {
  id?: number;
  title: string;
  slug: string;
  content: string;
  isActive: boolean;
}

export interface MegaMenuPayload {
  id?: number;
  title: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MegaGroupPayload {
  id?: number;
  menuId: number;
  title: string;
  sortOrder: number;
}

export interface MegaLinkPayload {
  id?: number;
  groupId: number;
  label: string;
  url: string;
  colorHex: string | null;
  sortOrder: number;
}

export interface MegaPromoPayload {
  id?: number;
  menuId: number;
  title: string;
  ctaLabel: string;
  url: string;
  image: string;
  sortOrder: number;
}

/* --------------------- homepage section config --------------------- */

/**
 * Canonical (nested) tab shape for tabbed_products sections — matches the
 * seed and src/components/home/section-renderer.tsx:
 *   config = { tabs: TabSource[], limit?, viewAllHref? }
 * The editor also writes each tab's limit into source.limit (the renderer's
 * per-tab override slot) alongside tab-level limit for forward compatibility.
 */
export interface TabSource {
  label: string;
  source: { type: "category" | "collection" | "bestseller" | "new"; slug: string };
  gender: Gender | "";
  limit: number;
}

export interface PromoBannerRow {
  image: string;
  title: string;
  ctaLabel: string;
  ctaUrl: string;
}

export interface NoticeRow {
  icon: (typeof NOTICE_ICONS)[number];
  title: string;
  subtitle: string;
}

export interface SectionPayload {
  id?: number;
  type: HomepageSectionType;
  title: string;
  subtitle: string;
  config: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
}

/* ---------------------------- settings ---------------------------- */

export interface GeneralPayload {
  storeName: string;
  tagline: string;
  logoText: string;
  logoImage: string | null;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  whatsapp: string;
}

export interface ShippingPayload {
  insideDhaka: number;
  outsideDhaka: number;
  freeShippingOver: number | null;
  deliveryNoteInside: string;
  deliveryNoteOutside: string;
}

export interface PaymentChannelPayload {
  enabled: boolean;
  mode: "manual" | "gateway";
  number: string;
  note: string;
}

export interface PaymentPayload {
  cod: { enabled: boolean; note: string };
  bkash: PaymentChannelPayload;
  nagad: PaymentChannelPayload;
}

export interface TrustBadgePayload {
  icon: string;
  title: string;
  subtitle: string;
}

export interface TrustBadgesPayload {
  badges: TrustBadgePayload[];
}

export interface FooterPayload {
  about: string;
  columns: { title: string; links: { label: string; url: string }[] }[];
  copyright: string;
  showNewsletter: boolean;
}
