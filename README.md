# Zevar by Zahid

A luxury fashion accessories e-commerce storefront for the Bangladeshi market — premium bags, watches, girls' ornaments and men's accessories, priced in BDT (৳) with Cash on Delivery, bKash and Nagad payments.

Built with **Next.js 16 (App Router, Turbopack) · React 19 · Tailwind CSS v4 · Drizzle ORM · PostgreSQL (Docker) · TypeScript strict**.

## Features

- Storefront: announcement bar, hero slideshow, mega menus, tabbed product carousels, product grids, collections, filters, pagination
- Product pages: variants (colors / One Size), specs, related products, SEO metadata
- Cart, wishlist and checkout (COD / bKash / Nagad with manual TrxID verification), order tracking
- Customer accounts and an admin dashboard (products, categories, orders, homepage sections, CMS pages, site settings)
- Fully seeded demo catalog: 52 products with real photography, 18 categories, 5 collections, 3 demo orders

## Prerequisites

- **Node.js ≥ 20** and **pnpm** (`npm i -g pnpm`)
- **Docker Desktop** (runs the PostgreSQL database; `pnpm db:up` starts it automatically)

## Setup

```bash
pnpm install        # install dependencies
pnpm db:up          # start Docker Postgres (zevar-db, port 5432)
pnpm db:migrate     # apply database migrations
pnpm db:images      # download demo imagery into public/ (~135 files, needs internet)
pnpm db:seed        # seed the full demo catalog (idempotent — truncates first)
pnpm dev            # start the dev server on http://localhost:3000
```

Copy `.env.example` to `.env.local` and adjust before seeding — the admin account is created from it.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server (Turbopack) |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint` | ESLint |
| `pnpm db:up` | Launch Docker Postgres (`zevar-db`), starting Docker Desktop if needed |
| `pnpm db:down` | Stop the database container |
| `pnpm db:generate` | Generate Drizzle migrations from `src/db/schema.ts` |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:push` | Push schema directly (no migration files) |
| `pnpm db:images` | Download/generate all demo images into `public/` |
| `pnpm db:seed` | Seed the full demo database (safe to re-run) |
| `pnpm db:studio` | Open Drizzle Studio |

## Admin & demo accounts

The admin user is created by `pnpm db:seed` from these variables in **`.env.local`**:

| Variable | Purpose |
| --- | --- |
| `ADMIN_EMAIL` | Admin login email (default `admin@zevar.com`) |
| `ADMIN_PASSWORD` | Admin login password (default `ZevarAdmin@2026`) |
| `ADMIN_NAME` | Admin display name |

Demo customer (sign in at `/account/login`): `nusrat@example.com` / `Customer@123`.

## Environment variables

Everything lives in `.env.local` (see `.env.example`): `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_*`, plus optional `BKASH_*` / `NAGAD_*` gateway keys — leave the payment keys empty to use manual TrxID verification mode.

## Replacing the demo images

All product photography under `public/products`, `public/hero`, `public/banners` and `public/categories` is demo imagery downloaded from Unsplash (free to use). To use your own:

1. Log into the **admin dashboard**, open a product and replace its images — the `images` array on each product drives the gallery and hover-swap.
2. For a wholesale swap, drop your files into `public/products/` (1200px+ webp/jpg) and re-point products via the admin, or edit the pools in `scripts/download-images.mjs` and re-run `pnpm db:images`.
3. Hero slides, banners and category tiles are admin-editable content (hero/banner tables and category records) — no code changes needed.

## Project layout

```
src/app/          routes (storefront, admin, auth)
src/components/   UI components
src/db/           Drizzle schema + pooled client
src/lib/          auth, queries, settings, utils, BD locations
scripts/          download-images.mjs, seed.ts, docker-up.mjs
public/           demo imagery (products, hero, banners, categories, brands)
drizzle/          generated migrations
```
