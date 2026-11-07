import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const genderEnum = pgEnum("gender", ["men", "women", "girls", "unisex"]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export const paymentMethodEnum = pgEnum("payment_method", ["cod", "bkash", "nagad"]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "refunded",
]);

export const collectionTypeEnum = pgEnum("collection_type", [
  "manual", // hand-picked products
  "new", // newest products
  "bestseller", // flagged best sellers
  "featured", // flagged featured
  "category", // all products of a category
  "sale", // comparePrice > price
]);

export const homepageSectionTypeEnum = pgEnum("homepage_section_type", [
  "hero",
  "notice",
  "featured_collections",
  "shop_by_category",
  "tabbed_products", // carousel with tabs (e.g. New Arrivals: Bags/Watches/Ornaments)
  "product_grid", // plain grid (e.g. Best Sellers)
  "promo_banner",
  "brands",
  "trust_badges",
  "newsletter",
  "showroom",
]);

/* ------------------------------------------------------------------ */
/* Auth & customers                                                    */
/* ------------------------------------------------------------------ */

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("admin"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }),
  passwordHash: text("password_hash").notNull(),
  isBlocked: boolean("is_blocked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customerAddresses = pgTable("customer_addresses", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 60 }).notNull().default("Home"),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  division: varchar("division", { length: 60 }).notNull(),
  district: varchar("district", { length: 60 }).notNull(),
  addressLine: text("address_line").notNull(),
  postcode: varchar("postcode", { length: 10 }),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Catalog                                                             */
/* ------------------------------------------------------------------ */

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }).notNull().unique(),
    parentId: integer("parent_id"),
    description: text("description"),
    image: text("image"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("categories_parent_idx").on(t.parentId)]
);

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 140 }).notNull().unique(),
  description: text("description"),
  logo: text("logo"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const colors = pgTable("colors", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 60 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  hex: varchar("hex", { length: 7 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 280 }).notNull().unique(),
    sku: varchar("sku", { length: 60 }).notNull().unique(),
    description: text("description"),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    brandId: integer("brand_id").references(() => brands.id, { onDelete: "set null" }),
    gender: genderEnum("gender").default("unisex"),
    /** current selling price in whole BDT (৳) */
    price: integer("price").notNull(),
    /** original price shown struck-through when higher than price */
    comparePrice: integer("compare_price"),
    /** ordered list of image urls */
    images: jsonb("images").$type<string[]>().notNull().default([]),
    specs: jsonb("specs").$type<{ label: string; value: string }[]>().notNull().default([]),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    stock: integer("stock").notNull().default(0),
    salesCount: integer("sales_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    isBestSeller: boolean("is_best_seller").notNull().default(false),
    seoTitle: varchar("seo_title", { length: 255 }),
    seoDescription: text("seo_description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brandId),
    index("products_created_idx").on(t.createdAt),
  ]
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    colorId: integer("color_id").references(() => colors.id, { onDelete: "set null" }),
    size: varchar("size", { length: 40 }),
    sku: varchar("sku", { length: 80 }),
    price: integer("price"), // optional override of product price
    stock: integer("stock").notNull().default(0),
    image: text("image"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)]
);

export const productColors = pgTable(
  "product_colors",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorId: integer("color_id")
      .notNull()
      .references(() => colors.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("product_color_uniq").on(t.productId, t.colorId)]
);

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  description: text("description"),
  image: text("image"),
  type: collectionTypeEnum("type").notNull().default("manual"),
  categoryId: integer("category_id").references(() => categories.id, {
    onDelete: "set null",
  }),
  limitCount: integer("limit_count").notNull().default(12),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const collectionProducts = pgTable(
  "collection_products",
  {
    id: serial("id").primaryKey(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("collection_product_uniq").on(t.collectionId, t.productId)]
);

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: varchar("order_number", { length: 30 }).notNull().unique(),
    customerId: integer("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    customerName: varchar("customer_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 20 }).notNull(),
    division: varchar("division", { length: 60 }).notNull(),
    district: varchar("district", { length: 60 }).notNull(),
    addressLine: text("address_line").notNull(),
    postcode: varchar("postcode", { length: 10 }),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    shippingFee: integer("shipping_fee").notNull().default(0),
    total: integer("total").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("cod"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("pending"),
    /** e.g. { trxId, senderNumber } for manual bKash/Nagad verification */
    paymentDetails: jsonb("payment_details").$type<Record<string, string>>(),
    status: orderStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_customer_idx").on(t.customerId),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    variantId: integer("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
    }),
    /** snapshot fields so history survives catalog edits */
    name: varchar("name", { length: 255 }).notNull(),
    variantName: varchar("variant_name", { length: 120 }),
    sku: varchar("sku", { length: 80 }),
    image: text("image"),
    unitPrice: integer("unit_price").notNull(),
    qty: integer("qty").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)]
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("wishlist_uniq").on(t.customerId, t.productId)]
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  source: varchar("source", { length: 60 }).notNull().default("footer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Content (all admin-customizable)                                    */
/* ------------------------------------------------------------------ */

export const pages = pgTable("pages", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  content: text("content").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const heroSlides = pgTable("hero_slides", {
  id: serial("id").primaryKey(),
  eyebrow: varchar("eyebrow", { length: 120 }),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 255 }),
  ctaLabel: varchar("cta_label", { length: 60 }).notNull().default("Shop Now"),
  ctaUrl: varchar("cta_url", { length: 255 }).notNull().default("/collections/all"),
  image: text("image").notNull(),
  mobileImage: text("mobile_image"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const megaMenus = pgTable("mega_menus", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 80 }).notNull(),
  url: varchar("url", { length: 255 }).notNull().default("#"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const megaMenuGroups = pgTable(
  "mega_menu_groups",
  {
    id: serial("id").primaryKey(),
    menuId: integer("menu_id")
      .notNull()
      .references(() => megaMenus.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 120 }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("mega_groups_menu_idx").on(t.menuId)]
);

export const megaMenuLinks = pgTable(
  "mega_menu_links",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => megaMenuGroups.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 140 }).notNull(),
    url: varchar("url", { length: 255 }).notNull(),
    /** optional color hex when the link represents a color facet */
    colorHex: varchar("color_hex", { length: 7 }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("mega_links_group_idx").on(t.groupId)]
);

export const megaMenuPromos = pgTable(
  "mega_menu_promos",
  {
    id: serial("id").primaryKey(),
    menuId: integer("menu_id")
      .notNull()
      .references(() => megaMenus.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    ctaLabel: varchar("cta_label", { length: 60 }).notNull().default("Shop Now"),
    url: varchar("url", { length: 255 }).notNull(),
    image: text("image").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("mega_promos_menu_idx").on(t.menuId)]
);

/**
 * Drives the entire homepage. `config` holds type-specific settings, e.g.
 * tabbed_products: { tabs: [{ label, source: { type: 'category', slug: 'bags' } }] }
 * promo_banner:    { image, title, text, ctaLabel, ctaUrl, align }
 */
export const homepageSections = pgTable("homepage_sections", {
  id: serial("id").primaryKey(),
  type: homepageSectionTypeEnum("type").notNull(),
  title: varchar("title", { length: 200 }),
  subtitle: varchar("subtitle", { length: 255 }),
  config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

/** Key → JSON value store for global settings groups. */
export const siteSettings = pgTable("site_settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Relations (for drizzle query API)                                   */
/* ------------------------------------------------------------------ */

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, { fields: [categories.parentId], references: [categories.id] }),
  children: many(categories),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  variants: many(productVariants),
  colors: many(productColors),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Color = typeof colors.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type CustomerAddress = typeof customerAddresses.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type HeroSlide = typeof heroSlides.$inferSelect;
export type MegaMenu = typeof megaMenus.$inferSelect;
export type MegaMenuGroup = typeof megaMenuGroups.$inferSelect;
export type MegaMenuLink = typeof megaMenuLinks.$inferSelect;
export type MegaMenuPromo = typeof megaMenuPromos.$inferSelect;
export type HomepageSection = typeof homepageSections.$inferSelect;
export type CmsPage = typeof pages.$inferSelect;
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type ProductWithRelations = Product & {
  category: Category | null;
  brand: Brand | null;
  variants?: ProductVariant[];
  colors?: (Color & { productId: number })[];
};
