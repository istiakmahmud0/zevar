# Zevar by Zahid — E-commerce Build Implementation Plan

> **Status: COMPLETE (8 Nov 2026).** All waves and tasks implemented, integrated, and verified end-to-end (GUI-tested flows + evidence in `gui-test-screenshots/`; manual checks confirmed). Run with `pnpm db:up && pnpm db:seed && pnpm dev` — admin at `/admin` (creds in README). Unticked checkboxes below are historical; this note supersedes them.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a premium luxury fashion accessories e-commerce site (bags, watches, girls' ornaments) for Bangladeshi customers, visually mirroring https://vl-purpose.com/en (layout, mega menu, product cards, carousels, spacing) with original "Zevar by Zahid" branding (gold + dark emerald), full Next.js stack, PostgreSQL + Drizzle, and a complete admin dashboard where everything is customizable.

**Architecture:** Next.js 16 App Router with Server Components + Server Actions for all mutations. PostgreSQL 17 (Docker) accessed via Drizzle ORM. Client-side cart/wishlist via zustand (localStorage persist). Homepage fully DB-driven (`homepage_sections` rows). Admin at `/admin` with JWT httpOnly cookie auth (jose + bcryptjs), guarded at layout level. Route group `(store)` holds all storefront pages sharing header/footer layout.

**Tech Stack:** Next.js 16.4.5, React 19, Tailwind CSS v4 (@theme tokens), TypeScript strict, drizzle-orm + node-postgres, zustand, embla-carousel-react, lucide-react, sonner, zod, bcryptjs, jose, sharp, pnpm.

**Spec:** Approved plan (this conversation) + reference site https://vl-purpose.com/en (structure/UX reference only — never copy its brand assets/images).

## Global Constraints

- **Package manager:** pnpm only. Never run npm/yarn installs.
- **Currency:** BDT whole-taka integers everywhere (`formatBDT` from `src/lib/utils.ts` → "৳12,500"). No floats for money.
- **Design tokens (exact values, Tailwind v4 `@theme`):**
  - `--color-ink: #141414` (text) · `--color-muted: #6F6A63` (secondary text)
  - `--color-emerald-900: #0B3C2E` (primary, dark sections, footer) · `--color-emerald-800: #0E4A39` (hover) · `--color-emerald-50: #F0F5F2` (tint)
  - `--color-gold-500: #C6A15B` (accent) · `--color-gold-300: #E3C98B` (accent light)
  - `--color-cream: #F7F4EE` (alt section bg) · `--color-line: #E8E4DC` (hairlines)
  - Fonts: `--font-serif: "Cormorant Garamond"` (display/headings, weights 500/600), `--font-sans: "Jost"` (everything else, weights 300–600). Load via `next/font/google` in root layout.
  - Buttons: `rounded-none`, uppercase, `tracking-[0.18em]`, `text-xs`/`text-[13px]`, solid emerald-900 bg → hover emerald-800, or outlined 1px ink. Gold used for eyebrows, hover underlines, badges — never large fills.
  - Product images 4:5 aspect (`aspect-[4/5]`), object-cover.
- **Reference fidelity:** Mirror vl-purpose.com patterns — announcement bar, wordmark header, hover mega menu (columns + 2 promo cards right), hero slideshow with eyebrow/title/CTA, tabbed product carousels with prev/next arrows + "View all", product cards (hover image swap → second image, slide-up "Add to cart" bar, small-caps brand, tiny SKU, name, "Sale price ৳X" with struck-through compare price, discount badge, sold-out state), slide-out filter panel, paginated grids, trust badge row, emerald footer with newsletter. Do NOT copy their logo, photos, or text.
- **No copyrighted assets.** Demo product images = curated Unsplash/Pexels photos downloaded locally to `public/products/`.
- **Server-only DB access:** all queries live in `src/lib/queries.ts` / `src/lib/settings.ts` (marked `"server-only"`). Client components receive serialized props.
- **Every form:** zod-validated server action + client-side inline error display. No `alert()`.
- **SEO/a11y:** every page has metadata; icon buttons have aria-labels; focus-visible rings; alt text on all images; keyboard-usable menus.
- **Commits:** conventional commits (`feat:`, `fix:`, `chore:`). Each work package commits ONLY its owned paths (explicit `git add <paths>`), never `git add -A`.

## Current State (already built & committed)

- ✅ Next.js 16.4.5 scaffold at repo root: `src/app/{layout,page,globals.css}`, TS strict, Tailwind v4 via Turbopack, ESLint.
- ✅ Deps installed: drizzle-orm, pg, drizzle-kit, zod, bcryptjs, jose, zustand, embla-carousel-react, lucide-react, sonner, clsx, tailwind-merge, sharp, tsx, dotenv (+types).
- ✅ Docker Postgres running (`zevar-db`, healthy, port 5432) via `docker-compose.yml`; `pnpm db:up` auto-launches Docker Desktop. Scripts in `package.json`: `db:up/down/generate/migrate/push/seed/studio/images`.
- ✅ `.env.local` + `.env.example`: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_EMAIL/PASSWORD/NAME`, BKASH_*/NAGAD_* placeholders.
- ✅ `src/db/schema.ts` — ALL tables defined & migrated (`drizzle/0000_*.sql` applied): admin_users, customers, customer_addresses, categories, brands, colors, products, product_variants, product_colors, collections, collection_products, orders, order_items, order_events, wishlist_items, newsletter_subscribers, pages, hero_slides, mega_menus, mega_menu_groups, mega_menu_links, mega_menu_promos, homepage_sections, site_settings. Enums: gender, order_status, payment_method, payment_status, collection_type, homepage_section_type. Exported types (Product, Category, …).
- ✅ `src/db/index.ts` — pooled `db` Drizzle client.
- ✅ `src/lib/utils.ts` — `cn`, `formatBDT`, `slugify`, `discountPercent`, `formatDate`, `formatDateTime`, `generateOrderNumber` (`ZV{YYYYMMDD}{4 rand}`).
- ✅ `src/lib/auth.ts` — `loginAdmin`, `logoutAdmin`, `getAdminSession`, `requireAdmin`, `hashPassword`, `loginCustomer`, `logoutCustomer`, `getCustomerSession` (jose JWT httpOnly cookies: `zevar_admin`, `zevar_customer`, 14d).
- ✅ `src/lib/bd-locations.ts` — `BD_DIVISIONS` (8 divisions → districts), `districtsOf(division)`.
- ✅ `src/lib/settings.ts` — `getSettings()` (React-cached; announcement/general/trustBadges/shipping/payment/footer with typed defaults + DB merge), `computeShippingFee(shipping, division, subtotal)`.
- ✅ `src/lib/queries.ts` — `getCategoryTree`, `getCategoryBySlug`, `getMegaMenu`, `getHomepageSections`, `getHeroSlides`, `listProducts(filters)` (category+children, collection types, price, colors via EXISTS, gender, availability, search ILIKE, sorts, pagination), `getProductsForSource(source)`, `getProductBySlug` (→variants+colors), `getRelatedProducts`, `getAllColors`, `getPriceBounds`, `getFeaturedCollections`, `getCollectionBySlug`, `getAllBrands`. Types: `ProductCardData = Product & { category, brand }`, `ProductFilters`, `ProductListResult`, `ProductDetail`, `MegaMenuData`.

**Read these files before starting any package.** They are the contracts.

---

## File Structure & Package Ownership

Parallel agents own DISJOINT subtrees. Never create/modify files outside your owned list; shared contracts come pre-built from earlier waves.

```
src/
  app/
    layout.tsx                  # [WP1] root: fonts, Toaster, metadata
    globals.css                 # [WP1] @theme tokens + base styles
    (store)/
      layout.tsx                # [WP2] header + footer + announcement + cart drawer
      page.tsx                  # [WP2] homepage (renders sections)
      collections/[slug]/page.tsx        # [WP3]
      products/[slug]/page.tsx           # [WP3]
      search/page.tsx                    # [WP3]
      cart/page.tsx                      # [WP4]
      checkout/page.tsx                  # [WP4]
      order/[orderNumber]/page.tsx       # [WP4]
      track-order/page.tsx               # [WP4]
      wishlist/page.tsx                  # [WP4]
      account/{login,register}/page.tsx  # [WP4]
      account/{page,orders/[id],addresses}/page.tsx  # [WP4]
      pages/[slug]/page.tsx              # [WP2]
      contact/page.tsx                   # [WP2]
    admin/                     # [WP5] entire subtree
    api/
      admin/upload/route.ts    # [WP5]
      payments/[provider]/callback/route.ts  # [WP5]
    sitemap.ts, robots.ts, not-found.tsx, error.tsx  # [WP6]
  components/
    ui/                        # [WP1] button, input, badge, price, section-header, container, quantity-stepper, empty-state, skeleton
    product/                   # [WP1] product-card, product-carousel, quick-view
    store/                     # [WP1] cart-store, wishlist-store (zustand)
    header/                    # [WP2] announcement-bar, header, mega-menu, search-overlay, mobile-nav, cart-drawer, cart-button
    footer/                    # [WP2] footer, newsletter-form
    home/                      # [WP2] hero-slider + all section components
    plp/                       # [WP3] filter-panel, sort-dropdown, active-filters, pagination, breadcrumbs
    pdp/                       # [WP3] gallery, variant-picker, add-to-cart-panel, accordion, related
    cart/                      # [WP4] cart-line, checkout-form, payment-methods, order-tracker
    account/                   # [WP4] auth-form, account-nav
    admin/                     # [WP5] all admin UI
  lib/
    actions/
      shop.ts                  # [WP4] placeOrder, subscribeNewsletter
      auth.ts                  # [WP4] customerLogin, customerRegister, customerLogout
      admin/                   # [WP5] products.ts, categories.ts, orders.ts, content.ts, settings.ts, customers.ts
    payments/                  # [WP4] index.ts, bkash.ts, nagad.ts (manual mode + gateway stubs)
    validators.ts              # [WP4] zod schemas shared client/server
    seo.ts                     # [WP6]
  db/                          # DONE (do not modify)
  lib core files               # DONE (do not modify)
scripts/
  download-images.mjs          # [WPA]
  seed.ts                      # [WPA]
public/
  products/                    # [WPA] demo images
  hero/, banners/, categories/ # [WPA] content images
```

---

# WAVE 1 — Foundation (single agent, sequential)

### Task 1.1: Design tokens & root layout

**Files:**
- Modify: `src/app/globals.css` (replace scaffold content)
- Modify: `src/app/layout.tsx`
- Modify: `next.config.ts`

**Produces:** the visual foundation every later component relies on.

- [ ] **Step 1: Write `globals.css`** with Tailwind v4 syntax:

```css
@import "tailwindcss";

@theme {
  --color-ink: #141414;
  --color-muted: #6f6a63;
  --color-emerald-900: #0b3c2e;
  --color-emerald-800: #0e4a39;
  --color-emerald-700: #145841;
  --color-emerald-50: #f0f5f2;
  --color-gold-500: #c6a15b;
  --color-gold-300: #e3c98b;
  --color-cream: #f7f4ee;
  --color-line: #e8e4dc;
  --font-serif: var(--cormorant), Georgia, serif;
  --font-sans: var(--jost), system-ui, sans-serif;
  --animate-fade-in: fade-in 0.5s ease both;
  --animate-slide-up: slide-up 0.4s ease both;
  --animate-marquee: marquee 22s linear infinite;
}
@keyframes fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes slide-up { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
@keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }

@layer base {
  html { @apply scroll-smooth; }
  body { @apply bg-white text-ink font-sans antialiased; }
  ::selection { @apply bg-gold-500/30; }
  :focus-visible { @apply outline-2 outline-offset-2 outline-emerald-900; }
}
@layer utilities {
  .container-x { @apply mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10; }
  .section-y { @apply py-12 sm:py-16 lg:py-20; }
  .link-underline { @apply relative after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-current after:transition-all hover:after:w-full; }
  .hide-scrollbar { scrollbar-width: none; }
  .hide-scrollbar::-webkit-scrollbar { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

- [ ] **Step 2: Root layout** — `next/font/google`: `Cormorant_Garamond` (weights 500,600, variable `--cormorant`) + `Jost` (weights 300,400,500,600, variable `--jost`); `<html lang="en" className={`${cormorant.variable} ${jost.variable}`}>`; metadata: title default `"Zevar by Zahid — Premium Fashion Accessories"`, template `"%s | Zevar by Zahid"`, description, openGraph basics; body renders `{children}` + `<Toaster position="bottom-center" richColors />` (sonner).

- [ ] **Step 3: `next.config.ts`** — `images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }, { protocol: "https", hostname: "images.pexels.com" }] }` (admin may add image URLs), `experimental: { serverActions: { bodySizeLimit: "8mb" } }`.

- [ ] **Step 4: Verify** — `pnpm build` passes (scaffold `page.tsx` still present; fine).
- [ ] **Step 5: Commit** — `git add src/app/globals.css src/app/layout.tsx next.config.ts && git commit -m "feat: design tokens, fonts, root layout"`

### Task 1.2: Cart & wishlist stores (zustand)

**Files:**
- Create: `src/components/store/cart-store.ts`
- Create: `src/components/store/wishlist-store.ts`

**Produces (exact API used by WP2/WP3/WP4):**

```ts
// cart-store.ts
"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productId: number;
  variantId: number | null;
  slug: string;
  name: string;
  variantName: string | null;
  sku: string;
  image: string;
  price: number;      // effective unit price (variant override ?? product price)
  qty: number;
  maxQty: number;     // stock available
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;    // cart drawer
  open: () => void;
  close: () => void;
  addItem: (item: CartItem, qty?: number) => void;   // merges same productId+variantId
  updateQty: (productId: number, variantId: number | null, qty: number) => void;
  removeItem: (productId: number, variantId: number | null) => void;
  clear: () => void;
}
export const useCart = create<CartState>()(persist((set) => ({ /* implement */ }), {
  name: "zevar-cart", version: 1,
}));
export const useCartCount = () => useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
export const useCartSubtotal = () => useCart((s) => s.items.reduce((n, i) => n + i.price * i.qty, 0));

// wishlist-store.ts — { ids: number[], toggle(id), has(id) } persisted as "zevar-wishlist"
```

Persist must skip `isOpen` (partialize). Implement both fully.

- [ ] Verify: `pnpm build` passes. Commit: `feat: cart & wishlist stores`.

### Task 1.3: UI primitives

**Files:** Create `src/components/ui/` files: `button.tsx`, `input.tsx`, `badge.tsx`, `price.tsx`, `section-header.tsx`, `quantity-stepper.tsx`, `empty-state.tsx`, `skeleton.tsx`.

Specs (server-safe, no "use client" unless needed):
- `Button({ variant: "solid" | "outline" | "gold" | "ghost", size: "sm" | "md" | "lg", loading?, ...rest })` — solid: `bg-emerald-900 text-white hover:bg-emerald-800`; outline: `border border-ink hover:bg-ink hover:text-white`; gold: `bg-gold-500 text-ink hover:bg-gold-300`; all `rounded-none uppercase tracking-[0.18em] text-xs font-medium px-6 py-3 transition-colors disabled:opacity-50`.
- `Input` / `Select` / `Textarea` wrappers: `w-full border border-line bg-white px-4 py-3 text-sm focus:border-emerald-900 rounded-none` + `error?: string` prop rendering red `text-xs text-red-600 mt-1`.
- `Badge({ children, tone: "sale" | "new" | "soldout" | "neutral" })` — sale: `bg-gold-500 text-ink`; soldout: `bg-ink text-white`; small uppercase `text-[10px] tracking-[0.14em] px-2 py-1`.
- `Price({ price, comparePrice, className })` — renders `<span>Sale price {formatBDT(price)}</span>` + struck `formatBDT(comparePrice)` in `text-muted line-through` when higher.
- `SectionHeader({ eyebrow?, title, subtitle?, viewAllHref? })` — centered: gold uppercase eyebrow `text-xs tracking-[0.25em]`, serif title `font-serif text-3xl sm:text-4xl lg:text-5xl font-medium`, optional subtitle `text-muted max-w-2xl mx-auto`, optional "View all →" link-underline under title.
- `QuantityStepper({ value, onChange, max })` — client component, − / + buttons `border border-line h-10 w-10`, value input `w-12 text-center border-y border-line`, clamps 1..max.
- `EmptyState({ icon?: LucideIcon, title, description, action? })` — centered py-20.
- `Skeleton` — `animate-pulse bg-cream`.

- [ ] Verify: build passes. Commit: `feat: ui primitives`.

### Task 1.4: Product card, carousel, quick view

**Files:** Create `src/components/product/product-card.tsx`, `product-carousel.tsx`, `quick-view.tsx`.

`ProductCard({ product: ProductCardData, priority?: boolean })` — **the signature component** (reference: vl-purpose product cards):
- Wrapper `<article>` group relative. Link wraps image area `relative aspect-[4/5] overflow-hidden bg-cream`.
- Image 1 `next/image fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 20vw"`; image 2 (if `product.images[1]`) absolutely stacked `opacity-0 group-hover:opacity-100 transition-opacity duration-500`.
- Badges top-left: `-15%` (gold) via `discountPercent`, `NEW` (emerald outline) if created within 14 days; top-right wishlist heart button (client) — filled when in wishlist store, aria-label "Add to wishlist"/"Remove from wishlist".
- Sold out (`stock <= 0`): grayscale image, `Badge tone="soldout"` centered "Sold out", no add-to-cart.
- Hover bottom overlay (desktop): "Add to cart" bar `translate-y-full group-hover:translate-y-0 transition-transform bg-ink/90 text-white text-xs uppercase tracking-[0.18em] py-3 text-center` → adds default variant to cart store + sonner toast; opens cart drawer. Mobile (no hover): separate "Add to cart" text-button under price.
- Info (below image, `pt-3`): brand `text-[11px] uppercase tracking-[0.2em] text-muted` (if present), SKU `text-[11px] text-muted` (`SKU: ZV-B-001`), name `text-sm font-medium leading-snug` (2-line clamp), `Price` component.
- Quick view button: small "Quick view" ghost button on image (bottom-left on hover, always visible as icon on mobile) → opens `QuickView`.

`QuickView({ product })` — client modal (dialog, backdrop blur, ESC close, focus trap): left image, right brand/name/price/description-clamp/variant chips (if ≤1 variant show simple), QuantityStepper, Add to cart, "View full details" link. Mounted by card via state.

`ProductCarousel({ items, eyebrow?, title, viewAllHref, tabs? })` — client component wrapping embla (`align: "start"`, `slidesToScroll: 1`, drag-free): header row = SectionHeader + prev/next chevron buttons (visible when scrollable, `hidden` at bounds); track `flex gap-4 sm:gap-6` each slide `w-[46%] sm:w-[31%] lg:w-[19%] shrink-0` containing ProductCard. Optional `tabs?: { label, href }[]` rendered as uppercase text buttons with active gold underline — when `tabs` provided, section is rendered by parent as multiple carousels (one per tab, toggled client-side via `ProductTabsCarousel` in same file: tabs switch which list shows).

- [ ] Verify: `pnpm build`. Commit: `feat: product card, carousel, quick view`.

---

# WAVE 2 — Parallel packages (dispatch as 5 concurrent agents)

**Coordination rules (every Wave-2 agent):** Work ONLY in owned paths. Read contracts first: `src/db/schema.ts`, `src/lib/queries.ts`, `src/lib/utils.ts`, `src/lib/settings.ts`, `src/lib/bd-locations.ts`, `src/lib/auth.ts`, WP1 components. Do not modify WP1 files or other packages' paths. Do not run `pnpm dev` (port conflicts); verify with `pnpm exec tsc --noEmit` then note it. Commit with explicit paths only. If a contract is missing, STOP and report instead of inventing a divergent one. Images may 404 until WPA finishes — that's fine.

---

### Package A (WPA): Demo images + seed

**Files:**
- Create: `scripts/download-images.mjs` (run via `pnpm db:images`)
- Create: `scripts/seed.ts` (run via `pnpm db:seed`)
- Create: `public/products/**`, `public/hero/*.jpg`, `public/banners/*.jpg`, `public/categories/*.jpg`, `public/brands/*.svg`
- Create: `README.md` (replace scaffold: setup steps, scripts, admin creds note, env vars)

**Task A1 — download-images.mjs:**
- Manifest of {url, out} pairs. Sources: Unsplash image URLs (`https://images.unsplash.com/photo-<id>?w=1200&q=80&fm=webp`) for: ~20 bag photos (handbags, totes, crossbody, clutches, backpacks — 2 per product), ~16 watch photos, ~18 ornament photos (earrings, necklaces, rings, bracelets, hair clips), 3 hero slides (fashion accessories flat-lay / model with handbag / jewelry macro), 6 promo banners (bag/watches/jewelry), 15 category tiles. Verify each is downloadable (follow redirects, write with `fs/promises`); on failure log & continue with placeholder (solid `#F0F5F2` JPEG generated via sharp). Concurrency 6. Output manifest JSON printed listing files written. Unsplash IDs must be real, known-good photo IDs (e.g. luxury handbag `photo-1584917865442-de89df76afd3`, watches `photo-1524592094714-0f0654e20314`, jewelry `photo-1599643478518-a784e5dc4c8f`, etc. — pick IDs you are confident exist; the script's fallback covers misses).
- [ ] Run `pnpm db:images`, verify `public/products` has 100+ files.

**Task A2 — seed.ts:**
- Load `.env.local` (dotenv), truncate content tables in FK-safe order (`TRUNCATE ... RESTART IDENTITY CASCADE` on: order_events, order_items, orders, wishlist_items, newsletter_subscribers, collection_products, collections, product_colors, product_variants, products, colors, brands, categories, mega_menu_links, mega_menu_promos, mega_menu_groups, mega_menus, hero_slides, homepage_sections, pages, site_settings, customer_addresses, customers, admin_users — keep `drizzle` migrations table).
- Admin user from env (bcryptjs hash). Demo customer `nusrat@example.com` / `Customer@123`.
- **Categories:** tops: Bags (6 subs: Ladies Handbags, Shoulder Bags, Tote Bags, Crossbody Bags, Clutch Bags, Backpacks), Watches (Men's, Women's, Casual, Luxury), Girls' Ornaments (Earrings, Necklaces, Rings, Bracelets, Hair Accessories). Each with `image` from `/categories/*.jpg`, sortOrder.
- **Colors (16):** Black #1A1A1A, White #FFFFFF, Brown #6B4A2F, Beige #E8DCC8, Tan #C8A97E, Gold #C6A15B, Silver #C0C0C0, Green #0B3C2E, Blue #1F3A5F, Red #8B1E2D, Pink #E8A0B4, Maroon #5C1A1A, Grey #8A8A8A, Navy #16213E, Cream #F5EFE0, Multicolor (gradient placeholder #C6A15B).
- **Brands (house lines):** Zevar Signature, Zevar Atelier, Z Classic, Zevar Time.
- **Products: ~52** (20 bags, 16 watches, 16 ornaments). Each: realistic name ("Milano Quilted Shoulder Bag", "Heritage Automatic Watch — Emerald Dial", "Aurelia Pearl Drop Earrings"), sku `ZV-B-001`…/`ZV-W-…`/`ZV-O-…`, slug, 2–3 images from downloaded files, price (bags 1890–8950, watches 2450–24900, ornaments 450–5900), ~40% with comparePrice (30–45% higher), stock 0–40 (make exactly 2 sold-out), gender mapping (bags: women/unisex; watches: men/women/unisex; ornaments: girls/women), specs [{label:"Material",value:"Genuine leather"},{label:"Warranty",…},…], tags, spread `isFeatured` (12) / `isBestSeller` (10) / `salesCount` 0–180. Variants: bags/watches get color variants (2–3 each linking colorIds + per-variant stock); ornaments get "One Size" variant. product_colors join rows matching variants.
- **Collections:** New Arrivals (type `new`), Best Sellers (`bestseller`), Featured (`featured`), Sale (`sale`), plus manual "Editor's Picks" with 6 hand-picked products via collection_products.
- **Mega menus:** Bags → groups [Shop by Category (6 subcat links), Shop by Color (8 color links with colorHex swatch)] + promos [{title:"Discover the Bags Edit", image:/banners/bags.jpg, cta:"Shop Now", url:/collections/bags}]; Watches → [Men's, Women's, Casual, Luxury links; By Color] + 2 promos; Ornaments → [5 subcats; Shop by Color] + 2 promos.
- **Hero slides (3):** eyebrow "New Season", title "The Art of Accessories", subtitle, CTA → /collections/bags, etc.
- **homepage_sections in reference order:** hero(1), notice(2, config: items[{icon:"truck",title,subtitle}×3 COD/delivery/returns]), featured_collections(3), shop_by_category(4, config:{layout:"2+4"}), tabbed_products(5, title "New Arrivals", tabs Bags/Watches/Ornaments → source type category), product_grid(6, "Best Sellers", source bestseller limit 8), tabbed_products(7, "Featured Bags", single tab), tabbed_products(8, "Watches — Men & Women", tabs Men/Women source category+gender via preset slug "watches" + config gender), tabbed_products(9, "Girls' Ornaments"), promo_banner(10, two-up config banners[{image,title,cta,url}×2]), brands(11), trust_badges(12), newsletter(13), showroom(14, config from settings general).
- **site_settings:** announcement/general/trust_badges/shipping/payment/footer per defaults in `src/lib/settings.ts` but footer columns filled (Shop, Customer Care, About links → /pages/* + /collections/*).
- **Pages:** About Us, Shipping & Delivery, Returns & Refunds, Privacy Policy, Terms of Service (markdown-ish text content).
- **Demo orders (3):** one `pending` COD, one `shipped` bKash (paymentDetails {trxId}), one `delivered`; each 1–3 order_items snapshotting real seeded products, order_events timelines, realistic BD addresses (Dhaka/Chattogram/Sylhet).
- [ ] **Step:** run `pnpm db:seed`; verify: psql count queries ≥52 products, 18 categories, 3 menus with groups+links, 14 sections, 3 orders; rerun is idempotent (truncate-first).
- [ ] Commit: `git add scripts/ public/ README.md && git commit -m "feat: demo image pipeline + full database seed"`.

### Package B (WP2): Store chrome + homepage

**Files:** everything in `src/components/header/`, `src/components/footer/`, `src/components/home/`, plus `src/app/(store)/layout.tsx`, `src/app/(store)/page.tsx`, `src/app/(store)/pages/[slug]/page.tsx`, `src/app/(store)/contact/page.tsx`. Delete scaffold `src/app/page.tsx` ONLY in your commit (page moves into route group).

**Task B1 — Header & mega menu:**
- `AnnouncementBar` (client, marquee rotate): settings.announcement.messages — emerald-900 bg, white `text-[11px] tracking-[0.2em] uppercase`, auto-rotate every speedSeconds with fade, dots optional.
- `Header` (client for interactions): top white, `sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur`. Desktop grid 3 zones: left = wordmark link `font-serif text-2xl tracking-[0.35em] "ZEVAR"` + tiny `text-[9px] tracking-[0.5em] text-gold-500 "BY ZAHID"` stacked; center = nav (`getMegaMenu` data passed as props from server layout); right = icon buttons (Search, User→/account, Heart→/wishlist with count badge, CartButton with count badge → opens drawer).
- `MegaMenu({ menu }: { menu: MegaMenuData[number] })`: hover-intent open (onMouseEnter/Leave with 120ms delay, also keyboard: button aria-expanded + focus-within). Panel: absolute full-width under header, `bg-white border-b border-line shadow-[0_20px_40px_rgba(0,0,0,0.06)]`, inner `container-x grid grid-cols-[1fr_1fr_1fr_360px] gap-10 py-10`: groups (group title `text-xs font-medium uppercase tracking-[0.22em] text-ink pb-3 border-b border-line mb-4`, links list `text-sm text-muted hover:text-ink space-y-2.5`; color links render 14px round swatch + name); promos column: 2 stacked image cards `aspect-[4/3] relative group` with gradient overlay, title serif white + `SHOP NOW →` gold link-underline.
- `SearchOverlay`: full-screen top sheet, big input autofocus (auto-complete via `/api/search?q=` — ALSO create `src/app/api/search/route.ts` returning top 6 `{name, slug, image, price}` from `listProducts({search:q, perPage:6})`), popular links.
- `MobileNav`: hamburger → left drawer (full menu tree with expandable sections), same search, account/wishlist/cart links.
- `CartDrawer` (client): right slide-over (zustand `isOpen`): line items (image, name, variant, qty stepper, remove), subtotal, free-shipping progress bar vs settings.shipping.freeShippingOver, "View Cart" + "Checkout" buttons, empty state.
- `src/app/(store)/layout.tsx` (server): fetch `getMegaMenu()`, `getCategoryTree()`, `getSettings()` → render AnnouncementBar + Header(props) + `{children}` + Footer + CartDrawer + MobileNav.

**Task B2 — Footer & newsletter:**
- `Footer`: emerald-900 bg, cream text `#F7F4EE`/white. Top: 4-col grid — brand (wordmark serif + about text + social icons FB/IG/WhatsApp from settings.general) + settings.footer.columns (title uppercase gold, links `text-sm text-white/70 hover:text-gold-300`). Newsletter band above columns: serif "Join the Zevar Circle", input + gold button, calls server action `subscribeNewsletter` (create `src/lib/actions/shop.ts` NOW with ONLY this action — zod email, insert onConflictDoNothing, returns ok/duplicate; WP4 will extend this file — coordinate: WP2 adds it, WP4 appends below a marked line).
- Payment strip: text badges "Cash on Delivery" / "bKash" (pink #E2136E border) / "Nagad" (orange #F6921E border) / "VISA" / "Mastercard".
- Bottom bar: copyright + "Powered by Zevar" + links to /pages/privacy-policy, /pages/terms-of-service.

**Task B3 — Homepage sections (`src/components/home/` + `page.tsx`):**
- `page.tsx` (server): `getHomepageSections()` → map type→component switch, each wrapped in `<section className="section-y container-x">` as appropriate. Suspense-wrap data sections.
- `HeroSlider` (client, embla autoplay-ish interval 6s): full-bleed `h-[70vh] min-h-[480px]`, image + left-aligned content block (eyebrow gold uppercase, serif title `text-5xl lg:text-7xl text-white`, subtitle, Button gold). Slide indicators (thin bars, active gold).
- `NoticeStrip`: 3 items row (icon + title + subtitle) from config, cream bg, hairline dividers.
- `FeaturedCollections`: 3 cards (collection.image, serif title, "Shop Now →"), hover image zoom `scale-105 transition duration-700`.
- `ShopByCategory`: layout "2+4": two tall tiles (`aspect-[4/5]` col-span) + 4 square tiles; category name serif center + subtle scrim; all link /collections/{slug}.
- `TabbedProductsSection`: title + tabs (from config) → `ProductCarousel` per active tab (products fetched server-side per tab via `getProductsForSource`, passed as prop map).
- `BestSellersGrid`: ProductCard grid `grid-cols-2 md:grid-cols-4` (8 items).
- `PromoBanners`: 2-up `md:grid-cols-2 gap-6`, image cards with overlay title + CTA.
- `BrandsStrip`: brand cards (logo or serif name) linking `/collections/all?brand={slug}` — NOTE: brand filter added by WP3 via searchParams; just link it.
- `TrustBadges`: 4 cols icon+title+subtitle (icons map: truck→Truck, shield→ShieldCheck, headset→Headset, lock→LockKeyhole from lucide).
- `NewsletterSection`: emerald bg band with form (same action).
- `ShowroomBanner`: settings.general.address/phone/hours + map placeholder tile.
- `pages/[slug]`: render `pages` table content (simple markdown paragraphs), 404 if inactive; generateMetadata.
- `contact`: settings info + form → `subscribeNewsletter`-style action (add `sendContactMessage` to shop.ts storing as newsletter source "contact" — simple).

- [ ] Verify: `pnpm exec tsc --noEmit` clean (DB may be unseeded; guard: components handle empty arrays gracefully). Commit: `git add src/app/\(store\) src/components/header src/components/footer src/components/home src/app/api/search src/lib/actions/shop.ts && git commit -m "feat: store chrome (header/mega menu/footer) + DB-driven homepage"`. Also `git rm src/app/page.tsx`.

### Package C (WP3): PLP + search + PDP

**Files:** `src/app/(store)/collections/[slug]/page.tsx`, `src/app/(store)/search/page.tsx`, `src/app/(store)/products/[slug]/page.tsx`, `src/components/plp/*`, `src/components/pdp/*`.

**Task C1 — Collection page:**
- Server page: resolve slug (category via `getCategoryBySlug`, collection via `getCollectionBySlug`, `all` special-case). Parse searchParams: `page, sort, min, max, colors (csv), gender (csv), availability, brand, q`. `listProducts` → pass `items`, `total`, filters, facet data (categories tree, colors, priceBounds) to client `CollectionView`.
- Breadcrumb (Home / Category / [Subcat]) centered above serif `text-4xl` title + `"{total} products"` muted.
- Toolbar: left "Filter" button (tune icon) opens `FilterPanel` slide-over left (mobile full-screen): sections — Category (tree radio, top + children of current), Price (min/max number inputs + quick ranges), Color (swatch grid multi), Gender (checkboxes Men/Women/Girls/Unisex), Availability (In stock/Out of stock radios), footer "Clear all" + "View results" (count). All mutations → URL searchParams via router.replace (shallow-feeling); active filters shown as removable chips above grid.
- Sort dropdown (custom, accessible listbox): Featured, Best selling, Newest, Price low→high, Price high→low, A–Z, Z–A.
- Grid: `grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10` of ProductCard.
- `Pagination`: numbered + prev/next, `?page=` preserves other params; show "Showing 1–24 of 214".
- Empty state per reference when 0 results.
- generateMetadata per category/collection (title/desc/canonical).

**Task C2 — Search page:** reuses CollectionView with `q` title `Search results for "q"`.

**Task C3 — PDP (`products/[slug]/page.tsx` + components):**
- Server: `getProductBySlug` (404 + notFound()), `getRelatedProducts`, settings. generateMetadata from seoTitle/seoDescription fallback name+description; JSON-LD Product script.
- Layout `lg:grid-cols-2 gap-12`: left `Gallery` (client): main image `aspect-[4/5]` with hover-zoom (transform-origin follows cursor, 1.8x, disabled on touch), thumbnails column (left on desktop, row on mobile), embla optional; click → lightbox dialog.
- Right info column (sticky on desktop `lg:sticky top-24 self-start`): breadcrumb small, brand link small-caps gold, serif H1 `text-3xl lg:text-4xl`, SKU muted, `Price` large (compare struck), short description prose-sm.
- `VariantPicker` (client): if variants → color swatch buttons (from product.colors/variants mapping, selected = gold ring) + size chips if variant.size; selection determines effective price (variant.price ?? product.price) + maxQty (variant stock ?? product.stock); sold-out disable.
- `AddToCartPanel` (client): QuantityStepper, Add to cart (Button solid, full width, adds CartItem {…effective values} + toast + open drawer), Buy now (adds + router.push("/checkout")), wishlist toggle text button.
- Trust line: COD badge, delivery estimate (Dhaka 1–2 days / outside 2–4 from settings), 7-day return note.
- Accordions (native `<details>` styled): Description (full), Specifications (specs table dl), Delivery & Returns (from settings text).
- Related: SectionHeader "You May Also Like" + ProductCarousel.
- Stock < 5 → "Only {n} left" gold text.

- [ ] Verify: tsc clean. Commit: `git add src/app/\(store\)/collections src/app/\(store\)/products src/app/\(store\)/search src/components/plp src/components/pdp && git commit -m "feat: collection/PLP with filters, search, product details page"`.

### Package D (WP4): Cart, checkout, orders, auth, account

**Files:** `src/app/(store)/{cart,checkout,order/[orderNumber],track-order,wishlist,account/**}/page.tsx`, `src/components/cart/*`, `src/components/account/*`, `src/lib/actions/auth.ts`, extend `src/lib/actions/shop.ts` (below WP2's marker comment), `src/lib/validators.ts`, `src/lib/payments/{index.ts,bkash.ts,nagad.ts}`.

**Task D1 — validators + payments lib:**
- `validators.ts`: `checkoutSchema = z.object({ customerName: z.string().min(2), email: z.string().email().optional().or(z.literal("")), phone: z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid BD phone number (01XXXXXXXXX)"), division: z.string().min(1), district: z.string().min(1), addressLine: z.string().min(10), postcode: z.string().optional(), notes: z.string().max(500).optional(), paymentMethod: z.enum(["cod","bkash","nagad"]), trxId: z.string().optional(), senderNumber: z.string().optional() })` with refine: trxId required when paymentMethod != cod. `loginSchema`, `registerSchema` (name, email, phone optional, password min 8 + confirm match), `addressSchema`.
- `payments/`: interface `PaymentOption { id, label, description, badgeColor }`; `resolvePaymentMethods(payment: PaymentSettings)` → enabled options; `validateManualPayment(method, {trxId})`. Gateway stubs: `createBkashCheckout(order)` / `createNagadCheckout(order)` — if env keys absent throw `PAYMENT_NOT_CONFIGURED` (UI falls back to manual instructions); document official API call sites in comments (token → create → execute flow).

**Task D2 — Cart & wishlist pages:**
- `/cart` (client page): line rows (image 4:5, name/variant/sku, QuantityStepper max=maxQty, remove icon, line total), order summary card (Subtotal, Shipping "Calculated at checkout", free-shipping hint, Checkout button), continue shopping link; empty state.
- `/wishlist` (client): reads wishlist store ids → fetch product data via `POST /api/wishlist` (create `src/app/api/wishlist/route.ts`: body {ids:number[]} → returns ProductCardData[] via drizzle in-list) → ProductCard grid; move-all-to-cart button optional.

**Task D3 — Checkout & orders:**
- `/checkout` (client page with server data): guard empty cart → redirect /cart with EmptyState. Two-column: left form — Contact (name, phone, email optional), Delivery address (division select → district select populated by `districtsOf`, addressLine textarea, postcode), payment methods radio cards (COD / bKash / Nagad with logos + notes; bKash/nagad selected → show merchant number from settings + "Send money then enter TrxID" + trxId + senderNumber inputs); right sticky Order summary (items mini-list, subtotal, shipping = `computeShippingFee(settings, division, subtotal)` live, total big, place order button full width).
- `placeOrder` server action in shop.ts: zod-validate input + server-side cart items re-price (accept items [{productId, variantId, qty}] — re-fetch prices/stock from DB, NEVER trust client prices; reject if stock insufficient or product inactive); compute totals; generate orderNumber; insert order + items + event "Order placed"; decrement stock + increment salesCount; clear nothing (client clears after success); return {ok, orderNumber} → client `clear()` + router.push(`/order/${orderNumber}`).
- `/order/[orderNumber]`: success page — big check icon, order number serif, summary (items, totals, payment method, address), status badge, "Track this order" hint (phone), continue shopping. Public but only shows what checkout shows (no PII beyond what customer entered).
- `/track-order`: form (orderNumber + phone) → server action verifies phone matches order → shows `OrderTracker` component: vertical timeline of order_events + status steps (Placed→Confirmed→Processing→Shipped→Delivered) with current highlighted gold.

**Task D4 — Customer auth + account:**
- `/account/login`, `/account/register` (centered card, serif title, forms with zod client errors, success → router.push("/account")); server actions use `loginCustomer`/`hashPassword` from lib/auth; register checks duplicate email.
- `(store)` layout unaffected; account pages server-gated: `getCustomerSession()` → redirect("/account/login") if null.
- `/account`: account nav sidebar (Overview, Orders, Addresses, Wishlist, Logout) + greeting; orders list (number, date, status badge, total, → detail).
- `/account/orders/[id]`: order detail (verifies customerId owns order), items, totals, OrderTracker, payment info.
- `/account/addresses`: CRUD addresses (zod addressSchema, BD selects), set default.
- Wishlist page: if logged in, also sync store ids → DB wishlist_items (action `syncWishlist(ids)`), merge on load.

- [ ] Verify: tsc clean. Commit: `git add src/app/\(store\)/cart src/app/\(store\)/checkout src/app/\(store\)/order src/app/\(store\)/track-order src/app/\(store\)/wishlist src/app/\(store\)/account src/components/cart src/components/account src/lib/actions src/lib/validators.ts src/lib/payments src/app/api/wishlist && git commit -m "feat: cart, checkout with COD/bKash/Nagad, order tracking, customer accounts"`.

### Package E (WP5): Admin dashboard

**Files:** `src/app/admin/**`, `src/components/admin/**`, `src/lib/actions/admin/**`, `src/app/api/admin/upload/route.ts`.

**Task E1 — Shell & auth:**
- `src/app/admin/login/page.tsx`: centered card, `adminLogin` action (`loginAdmin` from lib/auth) → redirect /admin.
- `src/app/admin/layout.tsx` (server): `getAdminSession()` → if null and path != login → redirect (layout can't know path: instead each admin page calls `await requireAdminPage()` helper created in `src/lib/actions/admin/session.ts` that redirects to /admin/login). Layout renders sidebar (emerald-900, logo, nav: Dashboard/Products/Categories/Collections/Orders/Customers/Newsletter/Content/Settings/Pages) + topbar (admin name, view store link, logout action) + `{children}`.
- Admin UI kit in `src/components/admin/`: `AdminTable` (sticky header, zebra hover), `Modal` (dialog for edit forms), `ImageUploader` (client: drag-drop + file input → POST /api/admin/upload (FormData) → returns {url}; previews grid with remove + reorder (up/down buttons); also accepts paste URL), `Toggle`, `StatusSelect`, `Pagination`.

**Task E2 — `/api/admin/upload`:** requireAdmin; sharp: resize max 1600w, webp q80, save `public/uploads/{yyyymm}-{rand}.webp`, return url. Validate mime + 5MB.

**Task E3 — Products CRUD** (`/admin/products` list: search, category filter, status filter, 20/page; `/admin/products/new` + `/admin/products/[id]` share `ProductForm`): fields — name, slug (auto from name, editable), sku, brand select, category select (tree), gender, price, comparePrice, stock, isActive/isFeatured/isBestSeller toggles, tags (comma), ImageUploader (ordered images), specs repeater (label/value rows), variants editor (name, color select, size, sku, price override, stock, image pick from uploaded), colors multi-select (syncs product_colors), seoTitle/Description, description (textarea). Actions: createProduct/updateProduct/deleteProduct (zod-validated, revalidatePath("/", "layout")).
**Task E4 — Categories** (tree list indented, form: name/slug/parent/image/active/sort), **Collections** (type select → conditional categoryId/manual product picker), **Brands** folded into Categories page tab.
**Task E5 — Orders**: list (status filter tabs with counts, search by number/phone, date), detail page — customer block, address, items table, totals, payment (method, status select, manual trxId verify → mark paid), status select → `updateOrderStatus` appends order_event + updates, timeline view, print-friendly.
**Task E6 — Customers** (list w/ order counts, detail w/ orders + addresses, block toggle), **Newsletter** (table + CSV export action `Content-Type: text/csv` download).
**Task E7 — Content**: Homepage sections editor (list with up/down/active toggle, edit modal per type: title/subtitle + JSON-lite editors per type — tabs editor (add/remove tab, label, source type+slug), promo banners images via uploader, etc.), Hero slides CRUD, Mega menu builder (menus → groups → links + promos nested editor), Announcement bar messages editor, CMS Pages CRUD (title/slug/content textarea markdown).
**Task E8 — Settings**: tabs — General (store info fields), Shipping (fees + free threshold + notes), Payment (COD toggle/note, bKash/Nagad mode+number+note; note: gateway keys from env), Trust badges editor (4× icon select/title/subtitle), Footer (about, columns repeater, copyright). Saves via `updateSetting(key, value)` action + revalidatePath("/", "layout").
- [ ] Verify: tsc clean. Commit: `git add src/app/admin src/components/admin src/lib/actions/admin src/app/api/admin && git commit -m "feat: complete admin dashboard"`.

---

# WAVE 3 — Integration & launch (sequential, main agent)

### Task 6.1: Integration build & fix
- Pull all package commits together (they're in one working tree — verify `git log`), run `pnpm build`, fix cross-package type slips (expected: minor prop mismatches), run `pnpm db:seed` if not yet, boot `pnpm dev`.

### Task 6.2: SEO & polish (`src/app/sitemap.ts`, `robots.ts`, `not-found.tsx`, `error.tsx`, `src/lib/seo.ts`)
- sitemap: home + categories + collections + all active products (chunked 5k). robots: allow all, disallow /admin, /account, /checkout, /cart; sitemap link. not-found: branded 404 (serif, gold). error: branded error + retry. Verify PDP/collection JSON-LD + breadcrumbs landed.

### Task 6.3: Browser verification (use browser-use:web-gui-tester skill)
- Flows: home renders all 14 sections w/ images; mega menu hover; hero slide; carousel arrows; PLP filter (color+price+availability) URL-driven; sort; pagination; PDP variant→add to cart→drawer; cart→checkout COD submit→confirmation→track-order by phone+number; wishlist; search; login/register; admin login→create product w/ upload→visible on storefront→edit order status→shows in tracker; newsletter. Screenshot each, fix visual deviations from reference (spacing/typography).

### Task 6.4: Final commit + handoff
- `git add -A && git commit -m "feat: seo, polish, verified e2e flows"`; summarize run instructions (db:up, db:seed, dev) + admin credentials + how to replace demo images.

## Self-Review (done)
- Spec coverage: announcement✓(B1) header/mega✓(B1) hero✓(B3) featured collections✓ categories✓ new arrivals✓ best sellers✓ bags/watches/ornaments sections✓(B3 tabs) promo banners✓ newsletter✓ footer✓ | PLP filters(category/price/color/gender/availability)✓ sort✓ pagination✓ quick view✓(1.4) wishlist✓ | PDP gallery/variants/qty/add/buy-now/related✓ | BDT/COD/bKash/Nagad✓(D1/D3) address BD✓ confirmation✓ tracking✓ | Admin products/categories/orders/customers/content/settings/uploads✓ | DB+Drizzle✓ Next full-stack✓ validation✓ SEO✓ a11y/reduced-motion✓ perf(next/image)✓.
- Type consistency: CartItem shape matches 1.2↔1.4↔D3; ProductCardData from queries used by 1.4/B/C; getMegaMenu type consumed by B1; settings getters used by B1/D3/E8. ✓
- Placeholders: none — every task names files, exact APIs, and behavior.
