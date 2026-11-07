# Zevar by Zahid — Premium Fashion Accessories E-commerce (Next.js Full-Stack)

Approved plan, updated per your notes: (1) **download all demo images locally** into `public/products` (curated free Unsplash/Pexels photos, no hotlinking), (2) use the frontend-design skill guidance for the visual system, (3) mirror vl-purpose.com's look as closely as possible with original Zevar branding (gold/emerald from your logo).

## Stack & Environment
- **Next.js 15** (App Router, TS, Server Components + Server Actions), **Tailwind CSS v4**, **Drizzle ORM** + **PostgreSQL 17 in Docker**, pnpm
- Deps: `drizzle-orm pg drizzle-kit zod bcryptjs jose zustand embla-carousel-react lucide-react sonner clsx tailwind-merge`
- `docker-compose.yml` Postgres container (port 5432) + scripts `db:up / db:down / db:migrate / db:seed / db:studio`; `db:up` attempts to launch Docker Desktop if not running
- `.env.local`: `DATABASE_URL`, `AUTH_SECRET`, admin seed credentials; `.env.example` committed; git repo initialized

## Database Schema (Drizzle — everything admin-customizable)
`admin_users`, `customers`, `customer_addresses` (BD division/district/area), `categories` (tree: Bags→6 subs, Watches→4, Girls' Ornaments→5), `brands`, `colors` (name+hex), `products` (sku, images, price + comparePrice in ৳, stock, gender, flags, specs, tags, SEO), `product_variants`, `product_colors`, `collections` (rule-based or manual) + `collection_products`, `orders` (ZV- number, BD address, paymentMethod cod|bkash|nagad, status flow), `order_items`, `order_events`, `wishlist_items`, `newsletter_subscribers`, `pages` (CMS), `hero_slides`, `mega_menus` + `mega_menu_groups` + `mega_menu_links` + `mega_menu_promos`, `homepage_sections` (type, config jsonb, sortOrder, isActive — drives entire homepage), `site_settings` (key→jsonb: announcement, general, trust badges, shipping rates, payment config, footer links, showroom).

**Seed:** admin user, categories with images, 16 colors, house brands, **~50 products with 2–3 locally-downloaded images each**, default settings, mega menu (facet columns + 2 promo images like reference), homepage sections in reference order, CMS pages, demo customer + 3 orders.

## Design System (mirroring reference look)
- **Fonts:** Cormorant Garamond (display serif) + Jost (UI/body)
- **Palette:** white bg, ink #141414, emerald #0B3C2E (dark sections/buttons), gold #C6A15B (accent), cream #F7F4EE, hairline #E8E4DC
- Reference-matched patterns: wordmark header, hover-open full-width mega menu (columns + 2 promo cards), hero slideshow, tabbed carousels, product cards (4:5, hover image-swap, slide-up Add to Cart, SKU + "Sale price ৳X", % off badge, sold-out state), trust badge row, rich footer + newsletter

## Storefront Pages
`/` (13 DB-driven sections in reference order) · `/collections/[slug]` (breadcrumb, count, slide-out filters: category/price/color/gender/availability, sort dropdown, paginated grid) · `/products/[slug]` (gallery+zoom, variants, qty, Add to Cart/Buy Now, wishlist, spec table, policy accordions, related carousel) · `/search` · `/cart` · `/checkout` (BD division→district form, shipping rates from settings, COD/bKash/Nagad) · `/order/[orderNumber]` · `/track-order` · `/account/*` (email+password auth) · `/wishlist` · `/pages/[slug]` · `/contact`

## Payments
`lib/payments/` abstraction: COD always; bKash/Nagad manual mode (merchant number + TrxID, admin verifies) with official API gateway flow auto-enabled once keys are saved in settings; callback route handlers included.

## Admin (`/admin`)
JWT httpOnly cookie auth (bcrypt + jose), middleware-guarded. Dashboard stats · Products CRUD + multi-image upload (sharp webp, drag-reorder) · Categories/Collections/Brands · Orders (status + payment + timeline) · Customers · Newsletter (+CSV) · Content (homepage sections reorder/toggle/edit, hero slides, mega menu builder, announcement, CMS pages) · Settings (store info, shipping, payment keys, trust badges, footer)

## Quality
Zod validation everywhere, SEO (metadata, sitemap, robots, JSON-LD), a11y, next/image + sharp optimization, Suspense streaming + revalidateTag caching.

## Milestones
1. Scaffold + Docker DB + schema + migrations + image download + seed → 2. Design system + header/mega menu/footer + homepage → 3. PLP + search → 4. PDP + cart + wishlist + quick view → 5. Checkout + payments + tracking + customer auth → 6. Admin dashboard → 7. SEO/a11y/polish → 8. Verify (clean build + browser-test all key flows)