/**
 * Zevar by Zahid — full database seed.
 *
 * Run:    pnpm db:seed   (from the project root; loads .env.local)
 *
 * - Idempotent: TRUNCATEs all content tables with RESTART IDENTITY CASCADE first.
 * - Creates admin (from ADMIN_EMAIL/ADMIN_PASSWORD/ADMIN_NAME env), a demo
 *   customer, the full catalog (3 top categories + 15 subs, 16 colors, 4 house
 *   brands, 52 products with variants/colors), collections, mega menus, hero,
 *   the 14 homepage sections, site settings, CMS pages and 3 demo orders.
 * - Product images reference the real files downloaded by `pnpm db:images`
 *   (reads public/products at runtime; cycles if fewer files than expected).
 * - Verifies row counts at the end and exits non-zero on assertion failure.
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { readdir } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import bcrypt from "bcryptjs";
import {
  adminUsers,
  brands,
  categories,
  collectionProducts,
  collections,
  colors,
  customerAddresses,
  customers,
  heroSlides,
  homepageSections,
  megaMenuGroups,
  megaMenuLinks,
  megaMenuPromos,
  megaMenus,
  orderEvents,
  orderItems,
  orders,
  pages,
  productColors,
  productVariants,
  products,
  siteSettings,
} from "../src/db/schema";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Deterministic RNG so repeated seeds produce identical data. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261107);
const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

/** Same implementation as src/lib/utils.ts#slugify (kept local so the seed
 *  stays free of UI dependencies). */
function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const round10 = (n: number) => Math.round(n / 10) * 10;

const daysAgo = (n: number, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 24, 0, 0);
  return d;
};

/* ------------------------------------------------------------------ */
/* Setup                                                               */
/* ------------------------------------------------------------------ */

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set. Ensure .env.local exists (copy .env.example).");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL, max: 10 });
const db = drizzle(pool);

const PRODUCTS_DIR = path.resolve(process.cwd(), "public", "products");

/** Product image files per family, e.g. { bag: ["/products/bag-01.webp", …] } */
async function discoverProductImages(): Promise<Record<"bag" | "watch" | "orn", string[]>> {
  let files: string[] = [];
  try {
    files = await readdir(PRODUCTS_DIR);
  } catch {
    console.warn(
      "WARNING: public/products not found — run `pnpm db:images` first. " +
        "Products will be seeded without images."
    );
  }
  const pick = (prefix: string) =>
    files
      .filter((f) => f.startsWith(prefix) && /\.(webp|jpe?g|png)$/i.test(f))
      .sort()
      .map((f) => `/products/${f}`);
  const out = { bag: pick("bag"), watch: pick("watch"), orn: pick("orn") };
  console.log(
    `image pools: bags=${out.bag.length} watches=${out.watch.length} ornaments=${out.orn.length}`
  );
  return out;
}

/* ------------------------------------------------------------------ */
/* Static catalog definitions                                          */
/* ------------------------------------------------------------------ */

type Gender = "men" | "women" | "girls" | "unisex";

interface ProductDef {
  name: string;
  sub: string; // subcategory slug
  price: number;
  brand: "signature" | "atelier" | "classic" | "time";
  gender: Gender;
  soldOut?: boolean;
}

const BAGS: ProductDef[] = [
  { name: "Milano Quilted Shoulder Bag", sub: "shoulder-bags", price: 5450, brand: "signature", gender: "women" },
  { name: "Sofia Leather Tote", sub: "tote-bags", price: 6250, brand: "atelier", gender: "women" },
  { name: "Nova Mini Crossbody", sub: "crossbody-bags", price: 3450, brand: "signature", gender: "women" },
  { name: "Elena Evening Clutch", sub: "clutch-bags", price: 2890, brand: "atelier", gender: "women" },
  { name: "Voyager Canvas Backpack", sub: "backpacks", price: 4650, brand: "classic", gender: "unisex" },
  { name: "Aria Top-Handle Handbag", sub: "ladies-handbags", price: 7250, brand: "signature", gender: "women" },
  { name: "Palermo Slouch Shoulder Bag", sub: "shoulder-bags", price: 5950, brand: "atelier", gender: "women" },
  { name: "Capri Woven Tote", sub: "tote-bags", price: 4850, brand: "classic", gender: "women" },
  { name: "Lune Belted Crossbody", sub: "crossbody-bags", price: 3950, brand: "signature", gender: "women", soldOut: true },
  { name: "Odette Satin Clutch", sub: "clutch-bags", price: 2450, brand: "atelier", gender: "women" },
  { name: "Trail Leather Backpack", sub: "backpacks", price: 6750, brand: "classic", gender: "unisex" },
  { name: "Bella Quilted Chain Bag", sub: "ladies-handbags", price: 6850, brand: "signature", gender: "women" },
  { name: "Marta Structured Satchel", sub: "shoulder-bags", price: 7450, brand: "atelier", gender: "women" },
  { name: "Dune Everyday Tote", sub: "tote-bags", price: 4250, brand: "classic", gender: "women" },
  { name: "Pixie Micro Crossbody", sub: "crossbody-bags", price: 2650, brand: "signature", gender: "women" },
  { name: "Saffron Box Clutch", sub: "clutch-bags", price: 2150, brand: "atelier", gender: "women" },
  { name: "Ridge Laptop Backpack", sub: "backpacks", price: 5250, brand: "classic", gender: "unisex" },
  { name: "Verona Flap Handbag", sub: "ladies-handbags", price: 7950, brand: "signature", gender: "women" },
  { name: "Coastal Straw Tote", sub: "tote-bags", price: 1890, brand: "classic", gender: "women" },
  { name: "Alba Soft Shoulder Bag", sub: "shoulder-bags", price: 8950, brand: "atelier", gender: "women" },
];

const WATCHES: ProductDef[] = [
  { name: "Heritage Automatic Watch — Emerald Dial", sub: "luxury-watches", price: 18900, brand: "time", gender: "men" },
  { name: "Meridian Chronograph Steel", sub: "luxury-watches", price: 24900, brand: "time", gender: "men" },
  { name: "Aurora Slim Rose Gold Watch", sub: "luxury-watches", price: 16500, brand: "time", gender: "women" },
  { name: "Atlas Day-Date Watch", sub: "mens-watches", price: 9450, brand: "classic", gender: "men" },
  { name: "Lyra Minimal White Watch", sub: "womens-watches", price: 5250, brand: "classic", gender: "women" },
  { name: "Nordic Mesh Silver Watch", sub: "womens-watches", price: 6450, brand: "classic", gender: "women" },
  { name: "Titan Field Watch", sub: "mens-watches", price: 7850, brand: "classic", gender: "men" },
  { name: "Soleil Sunray Dial Watch", sub: "womens-watches", price: 5950, brand: "classic", gender: "women" },
  { name: "Kyoto Automatic Skeleton", sub: "luxury-watches", price: 21500, brand: "time", gender: "men" },
  { name: "Pulse Smart Sport Watch", sub: "casual-watches", price: 4450, brand: "classic", gender: "unisex" },
  { name: "Everyday Canvas Strap Watch", sub: "casual-watches", price: 2450, brand: "classic", gender: "unisex" },
  { name: "Monaco Two-Tone Bracelet Watch", sub: "womens-watches", price: 8750, brand: "time", gender: "women" },
  { name: "Ranger GMT Watch", sub: "mens-watches", price: 11900, brand: "time", gender: "men" },
  { name: "Breeze Silicone Digital Watch", sub: "casual-watches", price: 2950, brand: "classic", gender: "unisex" },
  { name: "Luna Pearl Dial Watch", sub: "womens-watches", price: 7650, brand: "time", gender: "women" },
  { name: "Regent Moon Phase Watch", sub: "luxury-watches", price: 22900, brand: "time", gender: "men" },
];

const ORNAMENTS: ProductDef[] = [
  { name: "Aurelia Pearl Drop Earrings", sub: "earrings", price: 1850, brand: "signature", gender: "women" },
  { name: "Zara Gold Hoop Earrings", sub: "earrings", price: 950, brand: "classic", gender: "girls" },
  { name: "Nolita Statement Chandelier Earrings", sub: "earrings", price: 2250, brand: "atelier", gender: "women" },
  { name: "Mira Huggie Earrings Set", sub: "earrings", price: 1250, brand: "classic", gender: "girls" },
  { name: "Selene Pendant Necklace", sub: "necklaces", price: 2450, brand: "signature", gender: "women" },
  { name: "Ravenna Layered Chain Necklace", sub: "necklaces", price: 2850, brand: "atelier", gender: "women" },
  { name: "Tara Coin Choker", sub: "necklaces", price: 1150, brand: "classic", gender: "girls" },
  { name: "Estelle Pearl Strand Necklace", sub: "necklaces", price: 3450, brand: "atelier", gender: "women" },
  { name: "Solitaire Spark Ring", sub: "rings", price: 5900, brand: "signature", gender: "women" },
  { name: "Petra Twisted Band Ring", sub: "rings", price: 1650, brand: "classic", gender: "girls" },
  { name: "Nova Cluster Ring", sub: "rings", price: 3250, brand: "atelier", gender: "women" },
  { name: "Cascade Bangle Set", sub: "bracelets", price: 2150, brand: "signature", gender: "women" },
  { name: "Filigree Cuff Bracelet", sub: "bracelets", price: 3850, brand: "atelier", gender: "women" },
  { name: "Charm Link Bracelet", sub: "bracelets", price: 1550, brand: "classic", gender: "girls" },
  { name: "Rosette Hair Clip Set", sub: "hair-accessories", price: 750, brand: "signature", gender: "girls" },
  { name: "Pearl Bobby Pins — 6 pcs", sub: "hair-accessories", price: 450, brand: "classic", gender: "girls", soldOut: true },
];

const MENS: ProductDef[] = [
  { name: "Anchor Leather Bracelet", sub: "mens-bracelets", price: 1250, brand: "classic", gender: "men" },
  { name: "Onyx Beaded Bracelet", sub: "mens-bracelets", price: 1450, brand: "signature", gender: "men" },
  { name: "Steel Curb Chain Bracelet", sub: "mens-bracelets", price: 2450, brand: "signature", gender: "men" },
  { name: "Franco Silver Neck Chain", sub: "neck-chains", price: 2950, brand: "signature", gender: "men" },
  { name: "Rope Chain Necklace", sub: "neck-chains", price: 3450, brand: "atelier", gender: "men", soldOut: true },
  { name: "Cuban Link Chain — Gold Tone", sub: "neck-chains", price: 3950, brand: "atelier", gender: "men" },
  { name: "Reversible Formal Belt", sub: "belts", price: 1850, brand: "classic", gender: "men" },
  { name: "Casual Canvas Belt", sub: "belts", price: 950, brand: "classic", gender: "men" },
  { name: "Classic Cufflink & Tie Clip Set", sub: "cufflinks-tie-clips", price: 1650, brand: "atelier", gender: "men" },
  { name: "Pilot Keychain Gift Box", sub: "keychains-gifts", price: 650, brand: "classic", gender: "unisex" },
];

const COLORS: [name: string, hex: string][] = [
  ["Black", "#1A1A1A"],
  ["White", "#FFFFFF"],
  ["Brown", "#6B4A2F"],
  ["Beige", "#E8DCC8"],
  ["Tan", "#C8A97E"],
  ["Gold", "#C6A15B"],
  ["Silver", "#C0C0C0"],
  ["Green", "#0B3C2E"],
  ["Blue", "#1F3A5F"],
  ["Red", "#8B1E2D"],
  ["Pink", "#E8A0B4"],
  ["Maroon", "#5C1A1A"],
  ["Grey", "#8A8A8A"],
  ["Navy", "#16213E"],
  ["Cream", "#F5EFE0"],
  ["Multicolor", "#C6A15B"],
];

const BRANDS: { key: "signature" | "atelier" | "classic" | "time"; name: string; desc: string; logo: string }[] = [
  { key: "signature", name: "Zevar Signature", desc: "Our flagship line of quilted and chain-leather classics.", logo: "/brands/zevar-signature.svg" },
  { key: "atelier", name: "Zevar Atelier", desc: "Small-batch evening pieces crafted with couture finishes.", logo: "/brands/zevar-atelier.svg" },
  { key: "classic", name: "Z Classic", desc: "Everyday essentials — honest materials, honest prices.", logo: "/brands/z-classic.svg" },
  { key: "time", name: "Zevar Time", desc: "Precision timepieces with sapphire-hardened crystals.", logo: "/brands/zevar-time.svg" },
];

const CATEGORY_TREE: { name: string; slug: string; description: string; subs: [string, string, string][] }[] = [
  {
    name: "Bags",
    slug: "bags",
    description: "Handbags, totes, crossbody bags, clutches and backpacks in genuine leather and premium finishes.",
    subs: [
      ["Ladies Handbags", "ladies-handbags", "Structured and flap handbags for every occasion."],
      ["Shoulder Bags", "shoulder-bags", "Wear-everywhere shoulder silhouettes."],
      ["Tote Bags", "tote-bags", "Roomy totes for work, campus and travel."],
      ["Crossbody Bags", "crossbody-bags", "Hands-free mini and belt bags."],
      ["Clutch Bags", "clutch-bags", "Evening clutches and box bags."],
      ["Backpacks", "backpacks", "Canvas and leather backpacks built to last."],
    ],
  },
  {
    name: "Watches",
    slug: "watches",
    description: "Men's and women's wristwatches — from everyday quartz to automatic luxury pieces.",
    subs: [
      ["Men's Watches", "mens-watches", "Bold dials, steel bracelets, GMT and day-date functions."],
      ["Women's Watches", "womens-watches", "Slim profiles, mesh bracelets and pearl dials."],
      ["Casual Watches", "casual-watches", "Light, durable and easy to wear every day."],
      ["Luxury Watches", "luxury-watches", "Automatic movements, sapphire crystals, exhibition casebacks."],
    ],
  },
  {
    name: "Girls' Ornaments",
    slug: "girls-ornaments",
    description: "Earrings, necklaces, rings, bracelets and hair accessories in gold, silver and pearl finishes.",
    subs: [
      ["Earrings", "earrings", "Hoops, drops, huggies and chandeliers."],
      ["Necklaces", "necklaces", "Pendants, chokers and layered chains."],
      ["Rings", "rings", "Solitaires, bands and cluster settings."],
      ["Bracelets", "bracelets", "Bangles, cuffs and charm links."],
      ["Hair Accessories", "hair-accessories", "Clips, pins and pearl finishes."],
    ],
  },
  {
    name: "Men's Accessories",
    slug: "mens-accessories",
    description: "Bracelets, neck chains, belts, cufflinks and gifts — accessories crafted for men.",
    subs: [
      ["Bracelets", "mens-bracelets", "Leather, beaded and steel bracelets for men."],
      ["Neck Chains", "neck-chains", "Curb, Franco and rope chains in silver and gold tones."],
      ["Belts", "belts", "Formal leather and casual canvas belts."],
      ["Cufflinks & Tie Clips", "cufflinks-tie-clips", "Polished sets for formal wear."],
      ["Keychains & Gifts", "keychains-gifts", "Keychains, desk pieces and small gifting ideas."],
    ],
  },
];

/* Copy generators -------------------------------------------------- */

const BAG_MATERIALS = ["genuine cowhide leather", "pebbled vegan leather", "full-grain leather", "waxed canvas with leather trim", "saffiano leather"];
const BAG_HARDWARE = ["brushed gold", "polish silver", "antique brass", "gunmetal"];
const BAG_LININGS = ["suede", "cotton twill", "satin", "jacquard"];
const BAG_DETAILS = ["a magnetic flap closure", "an adjustable webbing strap", "a detachable chain strap", "top handles and a shoulder strap", "a zip-top closure with leather pulls"];

const bagDescription = (i: number, name: string) =>
  `The ${name} is cut from ${BAG_MATERIALS[i % BAG_MATERIALS.length]} and finished with ${BAG_HARDWARE[i % BAG_HARDWARE.length]} hardware. ` +
  `Designed with ${BAG_DETAILS[i % BAG_DETAILS.length]} and a ${BAG_LININGS[i % BAG_LININGS.length]} lining, it moves from workday to evening without effort. ` +
  `Room enough for your phone, wallet and cosmetics — and still beautifully compact.`;

const WATCH_MOVEMENTS = ["Japanese quartz movement", "automatic self-winding movement", "precision quartz chronograph", "automatic movement with 40-hour power reserve"];
const WATCH_CASES = ["40mm stainless steel case", "36mm rose-gold PVD case", "38mm brushed steel case", "42mm gunmetal case with exhibition back"];
const WATCH_STRAPS = ["genuine leather strap", "three-link steel bracelet", " milanese mesh bracelet", "canvas strap with leather keeper", "silicone strap"];

const watchDescription = (i: number, name: string) =>
  `The ${name} pairs a ${WATCH_MOVEMENTS[i % WATCH_MOVEMENTS.length]} with a ${WATCH_CASES[i % WATCH_CASES.length]} and a ${WATCH_STRAPS[i % WATCH_STRAPS.length].trim()}. ` +
  `A sapphire-hardened crystal keeps the dial crisp through daily wear, while luminous hands stay readable after dark. ` +
  `Presented in a Zevar gift box — ready to give, ready to wear.`;

const ORN_FINISHES = ["18k gold plating", "rhodium silver plating", "rose-gold plating", "hand-set cubic zirconia"];
const ORN_NOTES = ["nickel-free and gentle on sensitive skin", "tarnish-resistant with proper care", "lightweight enough for all-day wear", "finished with a secure lockback clasp"];

const ornamentDescription = (i: number, name: string) =>
  `The ${name} is crafted in brass with ${ORN_FINISHES[i % ORN_FINISHES.length]} — ${ORN_NOTES[i % ORN_NOTES.length]}. ` +
  `Each piece is quality-checked by hand in our Dhaka workshop and arrives in a signature Zevar pouch. ` +
  `Wear it solo for a quiet statement or layered with your everyday favourites.`;

const bagSpecs = (i: number) => [
  { label: "Material", value: BAG_MATERIALS[i % BAG_MATERIALS.length] },
  { label: "Hardware", value: `${BAG_HARDWARE[i % BAG_HARDWARE.length]} finish` },
  { label: "Lining", value: BAG_LININGS[i % BAG_LININGS.length] },
  { label: "Dimensions", value: `${26 + (i % 5)} × ${18 + (i % 4)} × ${9 + (i % 3)} cm` },
  { label: "Warranty", value: "1 year manufacturing warranty" },
];

const watchSpecs = (i: number) => [
  { label: "Movement", value: WATCH_MOVEMENTS[i % WATCH_MOVEMENTS.length] },
  { label: "Case", value: WATCH_CASES[i % WATCH_CASES.length] },
  { label: "Strap", value: WATCH_STRAPS[i % WATCH_STRAPS.length].trim() },
  { label: "Water Resistance", value: i % 3 === 0 ? "5 ATM" : "3 ATM" },
  { label: "Warranty", value: "2 years movement warranty" },
];

const ornamentSpecs = (i: number) => [
  { label: "Material", value: `Brass with ${ORN_FINISHES[i % ORN_FINISHES.length]}` },
  { label: "Stone", value: i % 2 === 0 ? "Freshwater pearl / cubic zirconia" : "Cubic zirconia" },
  { label: "Closure", value: i % 3 === 0 ? "Lockback clasp" : "Secure box clasp" },
  { label: "Skin Safe", value: "Nickel-free, hypoallergenic" },
  { label: "Warranty", value: "6 months plating warranty" },
];

const bagTags = (name: string, gender: Gender) => [
  "bags",
  name.toLowerCase().split(" ").pop() ?? "bag",
  gender === "unisex" ? "unisex" : "women",
  "zevar",
];
const watchTags = (name: string, gender: Gender) => ["watches", gender, "timepiece", "zevar"];
const ornamentTags = (name: string, gender: Gender) => [
  "ornaments",
  name.toLowerCase().split(" ").slice(-2).join("-"),
  gender === "girls" ? "girls" : "women",
  "zevar",
];

const MEN_MATERIALS = ["genuine leather", "stainless steel", "onyx and tiger-eye stone", "brass with 18k gold plating", "waxed canvas"];
const MEN_NOTES = ["built for daily wear", "tarnish-resistant finish", "adjustable fit", "arrives in a Zevar gift box"];

const menDescription = (i: number, name: string) =>
  `The ${name} is crafted from ${MEN_MATERIALS[i % MEN_MATERIALS.length]} — ${MEN_NOTES[i % MEN_NOTES.length]}. ` +
  `Quality-checked by hand in our Dhaka workshop and finished with secure, hard-wearing hardware. ` +
  `A quiet, confident piece that pairs with everything from office wear to weekend denim.`;

const menSpecs = (i: number) => [
  { label: "Material", value: MEN_MATERIALS[i % MEN_MATERIALS.length] },
  { label: "Finish", value: i % 2 === 0 ? "Polish silver tone" : "Antique gold tone" },
  { label: "Fit", value: i % 3 === 0 ? "Adjustable, 19–22 cm" : "Standard size" },
  { label: "Gift Ready", value: "Signature Zevar packaging" },
  { label: "Warranty", value: "6 months manufacturing warranty" },
];

const menTags = (name: string, gender: Gender) => [
  "mens accessories",
  name.toLowerCase().split(" ").slice(-2).join("-"),
  gender === "unisex" ? "unisex" : "men",
  "zevar",
];

/* ------------------------------------------------------------------ */
/* Main seed                                                           */
/* ------------------------------------------------------------------ */

async function run() {
  const images = await discoverProductImages();

  console.log("→ truncating content tables …");
  await pool.query(`TRUNCATE TABLE
    order_events, order_items, orders, wishlist_items, newsletter_subscribers,
    collection_products, collections, product_colors, product_variants, products,
    colors, brands, categories, mega_menu_links, mega_menu_promos, mega_menu_groups,
    mega_menus, hero_slides, homepage_sections, pages, site_settings,
    customer_addresses, customers, admin_users
    RESTART IDENTITY CASCADE`);

  /* ---------------- Auth users ---------------- */
  console.log("→ admin + demo customer …");
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@zevar.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ZevarAdmin@2026";
  const adminName = process.env.ADMIN_NAME ?? "Zahid";
  await db.insert(adminUsers).values({
    name: adminName,
    email: adminEmail,
    passwordHash: await bcrypt.hash(adminPassword, 10),
    role: "admin",
  });

  const [demoCustomer] = await db
    .insert(customers)
    .values({
      name: "Nusrat Sultana",
      email: "nusrat@example.com",
      phone: "01712-345678",
      passwordHash: await bcrypt.hash("Customer@123", 10),
    })
    .returning({ id: customers.id });

  await db.insert(customerAddresses).values({
    customerId: demoCustomer.id,
    label: "Home",
    fullName: "Nusrat Sultana",
    phone: "01712-345678",
    division: "Dhaka",
    district: "Dhaka",
    addressLine: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    postcode: "1205",
    isDefault: true,
  });

  /* ---------------- Categories ---------------- */
  console.log("→ categories (4 top + 20 subs) …");
  const catIdBySlug = new Map<string, number>();
  let catSort = 0;
  for (const top of CATEGORY_TREE) {
    const [row] = await db
      .insert(categories)
      .values({
        name: top.name,
        slug: top.slug,
        description: top.description,
        image: `/categories/${top.slug}.webp`,
        sortOrder: catSort++,
      })
      .returning({ id: categories.id });
    catIdBySlug.set(top.slug, row.id);
    for (const [name, slug, description] of top.subs) {
      const [sub] = await db
        .insert(categories)
        .values({
          name,
          slug,
          description,
          image: `/categories/${slug}.webp`,
          parentId: row.id,
          sortOrder: catSort++,
        })
        .returning({ id: categories.id });
      catIdBySlug.set(slug, sub.id);
    }
  }

  /* ---------------- Colors ---------------- */
  console.log("→ colors (16) …");
  const colorIdByName = new Map<string, number>();
  const colorHexByName = new Map<string, string>();
  {
    const rows = await db
      .insert(colors)
      .values(
        COLORS.map(([name, hex], i) => ({ name, slug: slugify(name), hex, sortOrder: i }))
      )
      .returning({ id: colors.id, name: colors.name, hex: colors.hex });
    for (const r of rows) {
      colorIdByName.set(r.name, r.id);
      colorHexByName.set(r.name, r.hex);
    }
  }

  /* ---------------- Brands ---------------- */
  console.log("→ brands (4 house lines) …");
  const brandIdByKey = new Map<string, number>();
  {
    const rows = await db
      .insert(brands)
      .values(BRANDS.map((b, i) => ({ name: b.name, slug: slugify(b.name), description: b.desc, logo: b.logo, sortOrder: i })))
      .returning({ id: brands.id });
    BRANDS.forEach((b, i) => brandIdByKey.set(b.key, rows[i].id));
  }

  /* ---------------- Products + variants + colors ---------------- */
  console.log("→ products (62) + variants + color joins …");

  const FEATURED = new Set([0, 3, 8, 12, 17, 19, 21, 26, 30, 35, 40, 47]);
  const BESTSELLER = new Set([1, 5, 10, 15, 18, 23, 28, 33, 44, 50]);

  const BAG_COLOR_CYCLE = ["Black", "Brown", "Beige", "Tan", "Maroon", "Navy", "Green", "Grey", "Cream", "White", "Red", "Pink"];
  const WATCH_COLOR_CYCLE = ["Silver", "Gold", "Black", "Brown", "Navy", "Grey", "Green"];

  interface InsertedProduct {
    id: number;
    name: string;
    sku: string;
    price: number;
    image: string;
    firstVariantId: number | null;
    firstVariantName: string | null;
  }
  const allProducts: InsertedProduct[] = [];

  let globalIndex = 0;

  const insertFamily = async (
    defs: ProductDef[],
    family: "bag" | "watch" | "orn",
    skuPrefix: "ZV-B" | "ZV-W" | "ZV-O" | "ZV-M",
    colorCycle: string[] | null,
    description: (i: number, name: string) => string,
    specs: (i: number) => { label: string; value: string }[],
    tags: (name: string, gender: Gender) => string[]
  ) => {
    const imgPool = images[family];
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const g = globalIndex++;
      const sku = `${skuPrefix}-${String(i + 1).padStart(3, "0")}`;

      // 2–3 images per product, cycling through the available pool
      const imgs: string[] = [];
      if (imgPool.length > 0) {
        const count = i % 3 === 0 ? 3 : 2;
        for (let k = 0; k < count; k++) {
          const url = imgPool[(i * 2 + k) % imgPool.length];
          if (!imgs.includes(url)) imgs.push(url);
        }
      }

      // ~40% of products get a compare price 30–45% higher
      let comparePrice: number | null = null;
      if (g % 5 < 2) {
        const factor = 1.3 + (g % 3) * 0.075; // 1.30 / 1.375 / 1.45
        comparePrice = round10(def.price * factor);
      }

      const stock = def.soldOut ? 0 : randInt(6, 40);
      const isBest = BESTSELLER.has(g);

      const [prod] = await db
        .insert(products)
        .values({
          name: def.name,
          slug: slugify(def.name),
          sku,
          description: description(i, def.name),
          categoryId: catIdBySlug.get(def.sub)!,
          brandId: brandIdByKey.get(def.brand)!,
          gender: def.gender,
          price: def.price,
          comparePrice,
          images: imgs,
          specs: specs(i),
          tags: tags(def.name, def.gender),
          stock,
          salesCount: isBest ? randInt(60, 180) : randInt(0, 180),
          isFeatured: FEATURED.has(g),
          isBestSeller: isBest,
          seoTitle: def.name, // bare name — the layout title template adds "| Zevar by Zahid"
          seoDescription: `Shop the ${def.name} at Zevar by Zahid — ৳${def.price.toLocaleString("en-IN")} with cash on delivery across Bangladesh.`,
          createdAt: daysAgo(90 - g * 1.6),
          updatedAt: daysAgo(Math.min(29, Math.floor(90 - g * 1.6))),
        })
        .returning({ id: products.id });

      // variants
      let firstVariantId: number | null = null;
      let firstVariantName: string | null = null;
      if (colorCycle) {
        const count = 2 + (i % 2); // 2–3 color variants
        const picked: string[] = [];
        for (let k = 0; k < count; k++) {
          const c = colorCycle[(i * 2 + k) % colorCycle.length];
          if (!picked.includes(c)) picked.push(c);
        }
        let remaining = stock;
        const variantRows = picked.map((colorName, vi) => {
          const isLast = vi === picked.length - 1;
          const vStock = isLast ? remaining : Math.min(remaining, Math.max(0, Math.floor(stock / picked.length) + randInt(-2, 3)));
          remaining -= vStock;
          return {
            productId: prod.id,
            name: colorName,
            colorId: colorIdByName.get(colorName)!,
            sku: `${sku}-${slugify(colorName).slice(0, 4).toUpperCase()}`,
            stock: vStock,
            image: imgs[0] ?? null,
            sortOrder: vi,
          };
        });
        const inserted = await db.insert(productVariants).values(variantRows).returning({ id: productVariants.id, name: productVariants.name });
        firstVariantId = inserted[0].id;
        firstVariantName = inserted[0].name;
        await db.insert(productColors).values(
          [...new Set(picked)].map((c) => ({ productId: prod.id, colorId: colorIdByName.get(c)! }))
        );
      } else {
        const [v] = await db
          .insert(productVariants)
          .values({ productId: prod.id, name: "One Size", sku: `${sku}-OS`, stock, image: imgs[0] ?? null, sortOrder: 0 })
          .returning({ id: productVariants.id, name: productVariants.name });
        firstVariantId = v.id;
        firstVariantName = v.name;
      }

      allProducts.push({ id: prod.id, name: def.name, sku, price: def.price, image: imgs[0] ?? "", firstVariantId, firstVariantName });
    }
  };

  await insertFamily(BAGS, "bag", "ZV-B", BAG_COLOR_CYCLE, bagDescription, bagSpecs, bagTags);
  await insertFamily(WATCHES, "watch", "ZV-W", WATCH_COLOR_CYCLE, watchDescription, watchSpecs, watchTags);
  await insertFamily(ORNAMENTS, "orn", "ZV-O", null, ornamentDescription, ornamentSpecs, ornamentTags);
  await insertFamily(MENS, "orn", "ZV-M", null, menDescription, menSpecs, menTags);

  /* ---------------- Collections ---------------- */
  console.log("→ collections (5 incl. Editor's Picks) …");
  const collectionDefs = [
    { title: "New Arrivals", slug: "new-arrivals", type: "new" as const, image: "/banners/new-arrivals.webp", description: "The latest drops across bags, watches and ornaments." },
    { title: "Best Sellers", slug: "best-sellers", type: "bestseller" as const, image: "/banners/gift.webp", description: "Loved by hundreds of customers across Bangladesh." },
    { title: "Featured", slug: "featured", type: "featured" as const, image: "/banners/jewelry.webp", description: "Hand-picked highlights from this season's edit." },
    { title: "Sale", slug: "sale", type: "sale" as const, image: "/banners/sale.webp", description: "Marked-down favourites — while stocks last." },
    { title: "Editor's Picks", slug: "editors-picks", type: "manual" as const, image: "/banners/bags.webp", description: "Six pieces our stylists cannot stop wearing." },
  ];
  const collectionIdBySlug = new Map<string, number>();
  {
    const rows = await db
      .insert(collections)
      .values(
        collectionDefs.map((c, i) => ({
          title: c.title,
          slug: c.slug,
          description: c.description,
          image: c.image,
          type: c.type,
          limitCount: 12,
          sortOrder: i,
        }))
      )
      .returning({ id: collections.id, slug: collections.slug });
    for (const r of rows) collectionIdBySlug.set(r.slug, r.id);
  }
  // Editor's Picks: 6 hand-picked products (bags ×2, watches ×2, ornaments ×2)
  const editorPicks = [0, 13, 20, 24, 36, 38];
  await db.insert(collectionProducts).values(
    editorPicks.map((gi, i) => ({
      collectionId: collectionIdBySlug.get("editors-picks")!,
      productId: allProducts[gi].id,
      sortOrder: i,
    }))
  );

  /* ---------------- Mega menus ---------------- */
  console.log("→ mega menus (4 menus, groups, links, promos) …");

  const MENU_COLOR_SETS: Record<string, string[]> = {
    bags: ["Black", "Brown", "Beige", "Tan", "Maroon", "Navy", "Green", "Cream"],
    watches: ["Black", "Silver", "Gold", "Brown", "Blue", "Green", "Grey", "Navy"],
    "girls-ornaments": ["Gold", "Silver", "Pink", "White", "Red", "Green", "Cream", "Multicolor"],
    "mens-accessories": ["Black", "Brown", "Silver", "Gold", "Navy", "Grey"],
  };

  const MENU_DEFS: { title: string; slug: string; promos: { title: string; cta: string; url: string; image: string }[] }[] = [
    {
      title: "Bags",
      slug: "bags",
      promos: [
        { title: "Discover the Bags Edit", cta: "Shop Now", url: "/collections/bags", image: "/banners/bags.webp" },
        { title: "New Season Leather", cta: "Explore", url: "/collections/ladies-handbags", image: "/categories/ladies-handbags.webp" },
      ],
    },
    {
      title: "Watches",
      slug: "watches",
      promos: [
        { title: "Timepieces That Last", cta: "Shop Watches", url: "/collections/watches", image: "/banners/watches.webp" },
        { title: "The Luxury Vault", cta: "Explore", url: "/collections/luxury-watches", image: "/categories/luxury-watches.webp" },
      ],
    },
    {
      title: "Ornaments",
      slug: "girls-ornaments",
      promos: [
        { title: "The Jewellery Edit", cta: "Shop Now", url: "/collections/girls-ornaments", image: "/banners/jewelry.webp" },
        { title: "Everyday Earrings", cta: "Explore", url: "/collections/earrings", image: "/categories/earrings.webp" },
      ],
    },
    {
      title: "Men's",
      slug: "mens-accessories",
      promos: [
        { title: "The Men's Edit", cta: "Shop Now", url: "/collections/mens-accessories", image: "/banners/sale.webp" },
        { title: "Gifts Under ৳1,000", cta: "Shop Gifts", url: "/collections/keychains-gifts", image: "/banners/gift.webp" },
      ],
    },
  ];

  for (let m = 0; m < MENU_DEFS.length; m++) {
    const def = MENU_DEFS[m];
    const topSlug = def.slug;
    const [menu] = await db
      .insert(megaMenus)
      .values({ title: def.title, url: `/collections/${topSlug}`, sortOrder: m })
      .returning({ id: megaMenus.id });

    // Group 1: sub-categories
    const subDefs = CATEGORY_TREE.find((t) => t.slug === topSlug)!.subs;
    const [catGroup] = await db
      .insert(megaMenuGroups)
      .values({ menuId: menu.id, title: "Shop by Category", sortOrder: 0 })
      .returning({ id: megaMenuGroups.id });
    await db.insert(megaMenuLinks).values(
      subDefs.map(([name, slug], i) => ({
        groupId: catGroup.id,
        label: name,
        url: `/collections/${slug}`,
        sortOrder: i,
      }))
    );

    // Group 2: colors with swatches
    const [colorGroup] = await db
      .insert(megaMenuGroups)
      .values({ menuId: menu.id, title: "Shop by Color", sortOrder: 1 })
      .returning({ id: megaMenuGroups.id });
    await db.insert(megaMenuLinks).values(
      MENU_COLOR_SETS[topSlug].map((colorName, i) => ({
        groupId: colorGroup.id,
        label: colorName,
        url: `/collections/${topSlug}?colors=${slugify(colorName)}`,
        colorHex: colorHexByName.get(colorName) ?? null,
        sortOrder: i,
      }))
    );

    // Promos
    await db.insert(megaMenuPromos).values(
      def.promos.map((p, i) => ({
        menuId: menu.id,
        title: p.title,
        ctaLabel: p.cta,
        url: p.url,
        image: p.image,
        sortOrder: i,
      }))
    );
  }

  /* ---------------- Hero slides ---------------- */
  console.log("→ hero slides (3) …");
  await db.insert(heroSlides).values([
    {
      eyebrow: "New Season",
      title: "The Art of Accessories",
      subtitle: "Hand-finished bags, timepieces and ornaments — curated for the modern Bangladeshi wardrobe.",
      ctaLabel: "Shop Bags",
      ctaUrl: "/collections/bags",
      image: "/hero/hero-01.webp",
      sortOrder: 0,
    },
    {
      eyebrow: "Timeless Craft",
      title: "Watches That Define You",
      subtitle: "From everyday quartz to automatic luxury — sapphire-hardened crystals, two-year warranty.",
      ctaLabel: "Shop Watches",
      ctaUrl: "/collections/watches",
      image: "/hero/hero-02.webp",
      sortOrder: 1,
    },
    {
      eyebrow: "Everyday Elegance",
      title: "Ornaments for Every Occasion",
      subtitle: "Gold-plated earrings, pearl strands and hair accessories, from ৳450.",
      ctaLabel: "Shop Ornaments",
      ctaUrl: "/collections/girls-ornaments",
      image: "/hero/hero-03.webp",
      sortOrder: 2,
    },
  ]);

  /* ---------------- Homepage sections (15) ---------------- */
  console.log("→ homepage sections (15) …");
  await db.insert(homepageSections).values([
    { type: "hero", sortOrder: 1, config: {} },
    {
      type: "notice",
      sortOrder: 2,
      config: {
        items: [
          { icon: "truck", title: "Fast Delivery", subtitle: "1–2 days inside Dhaka, 2–4 days outside" },
          { icon: "shield", title: "Cash on Delivery", subtitle: "Pay when you receive — all over Bangladesh" },
          { icon: "headset", title: "Easy Returns", subtitle: "7-day hassle-free return policy" },
        ],
      },
    },
    { type: "featured_collections", title: "Shop by Collection", sortOrder: 3, config: {} },
    { type: "shop_by_category", title: "Shop by Category", sortOrder: 4, config: { layout: "2+4" } },
    {
      type: "tabbed_products",
      title: "New Arrivals",
      sortOrder: 5,
      config: {
        tabs: [
          { label: "Bags", source: { type: "category", slug: "bags" } },
          { label: "Watches", source: { type: "category", slug: "watches" } },
          { label: "Ornaments", source: { type: "category", slug: "girls-ornaments" } },
          { label: "Men", source: { type: "category", slug: "mens-accessories" } },
        ],
        limit: 12,
        viewAllHref: "/collections/new-arrivals",
      },
    },
    {
      type: "product_grid",
      title: "Best Sellers",
      subtitle: "Our most-loved pieces this season",
      sortOrder: 6,
      config: { source: { type: "collection", slug: "best-sellers" }, limit: 8, viewAllHref: "/collections/best-sellers" },
    },
    {
      type: "tabbed_products",
      title: "Featured Bags",
      sortOrder: 7,
      config: {
        tabs: [{ label: "All Bags", source: { type: "category", slug: "bags" } }],
        limit: 12,
        viewAllHref: "/collections/bags",
      },
    },
    {
      type: "tabbed_products",
      title: "Watches — Men & Women",
      sortOrder: 8,
      config: {
        tabs: [
          { label: "Men", source: { type: "category", slug: "watches" }, gender: "men" },
          { label: "Women", source: { type: "category", slug: "watches" }, gender: "women" },
        ],
        limit: 12,
        viewAllHref: "/collections/watches",
      },
    },
    {
      type: "tabbed_products",
      title: "Men's Accessories",
      sortOrder: 9,
      config: {
        tabs: [
          { label: "All", source: { type: "category", slug: "mens-accessories" } },
          { label: "Bracelets", source: { type: "category", slug: "mens-bracelets" } },
          { label: "Neck Chains", source: { type: "category", slug: "neck-chains" } },
          { label: "Belts", source: { type: "category", slug: "belts" } },
        ],
        limit: 12,
        viewAllHref: "/collections/mens-accessories",
      },
    },
    {
      type: "tabbed_products",
      title: "Girls' Ornaments",
      sortOrder: 10,
      config: {
        tabs: [
          { label: "All", source: { type: "category", slug: "girls-ornaments" } },
          { label: "Earrings", source: { type: "category", slug: "earrings" } },
          { label: "Necklaces", source: { type: "category", slug: "necklaces" } },
          { label: "Rings", source: { type: "category", slug: "rings" } },
        ],
        limit: 12,
        viewAllHref: "/collections/girls-ornaments",
      },
    },
    {
      type: "promo_banner",
      sortOrder: 11,
      config: {
        banners: [
          { image: "/banners/bags.webp", title: "The Bags Edit", ctaLabel: "Shop Bags", ctaUrl: "/collections/bags" },
          { image: "/banners/sale.webp", title: "The Men's Edit", ctaLabel: "Shop Men's", ctaUrl: "/collections/mens-accessories" },
        ],
      },
    },
    { type: "brands", title: "Our House Lines", sortOrder: 12, config: {} },
    { type: "trust_badges", sortOrder: 13, config: {} },
    { type: "newsletter", sortOrder: 14, isActive: false, config: {} },
    { type: "showroom", sortOrder: 15, config: {} },
  ]);

  /* ---------------- Site settings ---------------- */
  console.log("→ site settings (6 groups) …");
  await db.insert(siteSettings).values([
    {
      key: "announcement",
      value: {
        messages: [
          "Free delivery on orders over ৳4,999",
          "Cash on Delivery available all over Bangladesh",
        ],
        speedSeconds: 5,
      },
    },
    {
      key: "general",
      value: {
        storeName: "Zevar by Zahid",
        tagline: "Premium Fashion Accessories",
        logoText: "ZEVAR",
        logoImage: null,
        phone: "+880 1345-731357",
        email: "zevarbyzahid@gmail.com",
        address: "Shop No- 13/C, Ground Floor, Theme Omor Plaza, Rajshahi, Bangladesh",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Theme+Omor+Plaza,+Rajshahi",
        facebook: "https://www.facebook.com/Zevarbyzahid/",
        instagram: "https://www.instagram.com/zevarbyzahid",
        tiktok: "https://www.tiktok.com/@zevar.by.zahid",
        whatsapp: "8801345731357",
      },
    },
    {
      key: "trust_badges",
      value: {
        badges: [
          { icon: "truck", title: "Fast Delivery", subtitle: "All over Bangladesh" },
          { icon: "shield", title: "Genuine Products", subtitle: "Quality guaranteed" },
          { icon: "headset", title: "Customer Care", subtitle: "Sat–Thu, 10am–8pm" },
          { icon: "lock", title: "Secure Payment", subtitle: "bKash · Nagad · COD" },
        ],
      },
    },
    {
      key: "shipping",
      value: {
        insideDhaka: 70,
        outsideDhaka: 130,
        freeShippingOver: 4999,
        deliveryNoteInside: "Delivered within 1–2 working days",
        deliveryNoteOutside: "Delivered within 2–4 working days",
      },
    },
    {
      key: "payment",
      value: {
        cod: { enabled: true, note: "Pay cash when you receive the order" },
        bkash: { enabled: true, mode: "manual", number: "01345-731357", note: "Send money to the bKash merchant number, then enter the TrxID" },
        nagad: { enabled: true, mode: "manual", number: "01345-731357", note: "Send money to the Nagad merchant number, then enter the TrxID" },
      },
    },
    {
      key: "footer",
      value: {
        about:
          "Zevar by Zahid curates premium bags, watches, girls' ornaments and men's accessories for the modern Bangladeshi wardrobe — genuine quality, elegant design, honest prices.",
        columns: [
          {
            title: "Shop",
            links: [
              { label: "Bags", url: "/collections/bags" },
              { label: "Watches", url: "/collections/watches" },
              { label: "Girls' Ornaments", url: "/collections/girls-ornaments" },
              { label: "Men's Accessories", url: "/collections/mens-accessories" },
              { label: "New Arrivals", url: "/collections/new-arrivals" },
              { label: "Best Sellers", url: "/collections/best-sellers" },
            ],
          },
          {
            title: "Customer Care",
            links: [
              { label: "Track Order", url: "/track-order" },
              { label: "Contact", url: "/contact" },
              { label: "Shipping", url: "/pages/shipping-and-delivery" },
              { label: "Returns", url: "/pages/returns-and-refunds" },
            ],
          },
          {
            title: "About",
            links: [
              { label: "About Us", url: "/pages/about-us" },
              { label: "Privacy", url: "/pages/privacy-policy" },
              { label: "Terms", url: "/pages/terms-of-service" },
            ],
          },
        ],
        copyright: "© 2026 Zevar by Zahid. All rights reserved.",
        showNewsletter: false,
      },
    },
  ]);

  /* ---------------- CMS pages ---------------- */
  console.log("→ CMS pages (5) …");
  await db.insert(pages).values([
    {
      title: "About Us",
      slug: "about-us",
      content: `## The Zevar Story

Zevar by Zahid began with a simple frustration: finding a genuinely well-made handbag or watch in Bangladesh meant either imported prices or compromise. We set out to change that.

## What We Curate

Every piece in our catalogue — from a ৳450 set of pearl bobby pins to an automatic luxury watch — is selected for three things: honest materials, careful finishing, and a price we would pay ourselves. Our four house lines (Zevar Signature, Zevar Atelier, Z Classic and Zevar Time) each cover a different mood, from everyday essentials to small-batch evening pieces.

## Quality You Can Check

Before an order leaves our Dhanmondi studio, it is inspected by hand — stitching, plating, movement, clasps. If a piece does not pass, it does not ship. Simple as that.

## Made for Bangladesh

We deliver to all 64 districts with Cash on Delivery, bKash and Nagad. Our customer care team answers Sat–Thu, 10am–8pm, in Bangla or English — whichever you prefer.`,
    },
    {
      title: "Shipping & Delivery",
      slug: "shipping-and-delivery",
      content: `## Delivery Times

Inside Dhaka we deliver within 1–2 working days. Outside Dhaka, orders reach most districts within 2–4 working days via our courier partners.

## Delivery Charges

Delivery is ৳70 inside Dhaka and ৳130 for the rest of Bangladesh. Orders over ৳4,999 ship free, anywhere in the country.

## Order Processing

Orders confirmed before 4pm are dispatched the same day. You will receive an SMS with your tracking number as soon as your parcel leaves our studio.

## Things to Know

Delivery times may extend by a day during campaign periods and national holidays. A valid phone number helps our riders reach you first time — please double-check it at checkout.`,
    },
    {
      title: "Returns & Refunds",
      slug: "returns-and-refunds",
      content: `## 7-Day Returns

Not in love with your piece? You may return it within 7 days of delivery for an exchange or a full refund, provided it is unused and in its original packaging with tags intact.

## How to Start a Return

Message our customer care team with your order number and a photo of the item. We will arrange a reverse pickup where available, or guide you to the nearest courier point.

## Refund Timelines

Once the return reaches us and passes inspection, refunds are processed within 3 working days. bKash and Nagad refunds land back in the originating wallet; COD refunds are sent via mobile financial services.

## Non-Returnable Items

For hygiene reasons, pierced earrings and opened cosmetic-style items cannot be returned unless faulty. Faulty items are always covered — see our warranty terms on the product page.`,
    },
    {
      title: "Privacy Policy",
      slug: "privacy-policy",
      content: `## What We Collect

To fulfil your order we collect your name, phone number, delivery address and email. If you pay by bKash or Nagad we store the transaction ID you provide — never your wallet PIN or full account credentials.

## How We Use It

Your information is used to process orders, arrange delivery, provide customer care and — only if you opt in — send you occasional offers. We do not sell your personal data to anyone.

## Cookies

Our site uses essential cookies to keep your cart and session working, and anonymous analytics to understand which pages need improvement. You can disable non-essential cookies in your browser at any time.

## Your Rights

You may request a copy of your data, correct it, or ask us to delete your account entirely by contacting hello@zevar.com.bd. We respond to every such request within 7 days.`,
    },
    {
      title: "Terms of Service",
      slug: "terms-of-service",
      content: `## Using This Store

By placing an order on Zevar by Zahid you confirm that the details you provide are accurate and that you are at least 18 years of age, or shopping with a guardian's permission.

## Prices & Payments

All prices are in Bangladeshi Taka and include VAT where applicable. We accept Cash on Delivery, bKash and Nagad. For manual mobile payments, orders are confirmed only after the TrxID is verified.

## Order Acceptance

An order is a request to buy. We may decline or cancel an order if a piece has sold out, a pricing error has occurred, or a delivery address falls outside our serviceable network — in which case any payment is refunded in full.

## Warranty & Liability

Bags and ornaments carry a 6–12 month manufacturing warranty; watches carry 24 months on the movement. Our liability is limited to the value of the item purchased. These terms are governed by the laws of Bangladesh.`,
    },
  ]);

  /* ---------------- Demo orders ---------------- */
  console.log("→ demo orders (3) + items + events …");

  const pickItem = (gi: number, qty: number) => {
    const p = allProducts[gi];
    return {
      productId: p.id,
      variantId: p.firstVariantId,
      name: p.name,
      variantName: p.firstVariantName,
      sku: p.sku,
      image: p.image || null,
      unitPrice: p.price,
      qty,
      lineTotal: p.price * qty,
    };
  };

  // Order 1 — pending, COD, Dhaka
  {
    const items = [pickItem(0, 1), pickItem(35, 1)]; // Milano bag 5450 + Luna Pearl Dial 7650
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const created = daysAgo(1, 14);
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber: "ZV202611060042",
        customerId: demoCustomer.id,
        customerName: "Nusrat Sultana",
        email: "nusrat@example.com",
        phone: "01712-345678",
        division: "Dhaka",
        district: "Dhaka",
        addressLine: "House 12, Road 5, Dhanmondi, Dhaka 1205",
        postcode: "1205",
        subtotal,
        shippingFee: 0, // free over ৳4,999
        total: subtotal,
        paymentMethod: "cod",
        paymentStatus: "pending",
        status: "pending",
        createdAt: created,
        updatedAt: created,
      })
      .returning({ id: orders.id });
    await db.insert(orderItems).values(items.map((it) => ({ ...it, orderId: order.id })));
    await db.insert(orderEvents).values({
      orderId: order.id,
      status: "pending",
      note: "Order placed via website — awaiting confirmation call.",
      createdAt: created,
    });
  }

  // Order 2 — shipped, bKash, Chattogram
  {
    const items = [pickItem(13, 1), pickItem(40, 2)]; // Marta Satchel 7450 + Selene Pendant 2450×2
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const created = daysAgo(9, 10);
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber: "ZV202610291017",
        customerId: demoCustomer.id,
        customerName: "Nusrat Sultana",
        email: "nusrat@example.com",
        phone: "01811-223344",
        division: "Chattogram",
        district: "Chattogram",
        addressLine: "Flat 4B, Sheikh Mujib Road, Agrabad, Chattogram",
        postcode: "4100",
        subtotal,
        shippingFee: 0,
        total: subtotal,
        paymentMethod: "bkash",
        paymentStatus: "paid",
        paymentDetails: { trxId: "9F7K2MQX81", senderNumber: "01811223344" },
        status: "shipped",
        createdAt: created,
        updatedAt: daysAgo(1, 16),
      })
      .returning({ id: orders.id });
    await db.insert(orderItems).values(items.map((it) => ({ ...it, orderId: order.id })));
    await db.insert(orderEvents).values([
      { orderId: order.id, status: "pending", note: "Order placed via website.", createdAt: created },
      { orderId: order.id, status: "confirmed", note: "bKash payment verified (TrxID 9F7K2MQX81).", createdAt: daysAgo(9, 12) },
      { orderId: order.id, status: "processing", note: "Items picked and quality-checked at Dhanmondi studio.", createdAt: daysAgo(8, 15) },
      { orderId: order.id, status: "shipped", note: "Handed to courier — AWB CN778120344BD.", createdAt: daysAgo(6, 11) },
    ]);
  }

  // Order 3 — delivered, Nagad, Sylhet (guest)
  {
    const items = [pickItem(49, 2)]; // Charm Link Bracelet 1550×2 = 3100
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const shippingFee = 130; // outside Dhaka, below free threshold
    const created = daysAgo(52, 9);
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber: "ZV202609161033",
        customerId: null,
        customerName: "Rifat Ahmed",
        email: "rifat.ahmed@example.com",
        phone: "01911-556677",
        division: "Sylhet",
        district: "Sylhet",
        addressLine: "Room 214, Zindabazar Point, Sylhet",
        postcode: "3100",
        notes: "Please call before delivery.",
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        paymentMethod: "nagad",
        paymentStatus: "paid",
        paymentDetails: { trxId: "NGD77341029", senderNumber: "01911556677" },
        status: "delivered",
        createdAt: created,
        updatedAt: daysAgo(48, 13),
      })
      .returning({ id: orders.id });
    await db.insert(orderItems).values(items.map((it) => ({ ...it, orderId: order.id })));
    await db.insert(orderEvents).values([
      { orderId: order.id, status: "pending", note: "Order placed via website.", createdAt: created },
      { orderId: order.id, status: "confirmed", note: "Nagad payment verified (TrxID NGD77341029).", createdAt: daysAgo(52, 11) },
      { orderId: order.id, status: "processing", note: "Packed with gift wrap as requested.", createdAt: daysAgo(51, 10) },
      { orderId: order.id, status: "shipped", note: "Handed to courier for Sylhet.", createdAt: daysAgo(50, 17) },
      { orderId: order.id, status: "delivered", note: "Delivered and signed for by the customer.", createdAt: daysAgo(48, 13) },
    ]);
  }

  /* ---------------- Verification ---------------- */
  console.log("\n==== seeded counts ====");
  const count = async (table: string) => {
    const r = await pool.query<{ n: string }>(`SELECT count(*)::text AS n FROM ${table}`);
    return Number(r.rows[0].n);
  };

  const c = {
    adminUsers: await count("admin_users"),
    customers: await count("customers"),
    categories: await count("categories"),
    colors: await count("colors"),
    brands: await count("brands"),
    products: await count("products"),
    variants: await count("product_variants"),
    productColors: await count("product_colors"),
    collections: await count("collections"),
    collectionProducts: await count("collection_products"),
    menus: await count("mega_menus"),
    menuGroups: await count("mega_menu_groups"),
    menuLinks: await count("mega_menu_links"),
    menuPromos: await count("mega_menu_promos"),
    heroSlides: await count("hero_slides"),
    sections: await count("homepage_sections"),
    settings: await count("site_settings"),
    pages: await count("pages"),
    orders: await count("orders"),
    orderItems: await count("order_items"),
    orderEvents: await count("order_events"),
  };
  console.table(c);

  const groupsPerMenu = await pool.query<{ menu_id: number; n: string }>(
    `SELECT menu_id, count(*)::text AS n FROM mega_menu_groups GROUP BY menu_id`
  );
  const eventsPerOrder = await pool.query<{ order_id: number; n: string }>(
    `SELECT order_id, count(*)::text AS n FROM order_events GROUP BY order_id`
  );

  const errors: string[] = [];
  if (c.products < 62) errors.push(`expected >= 62 products, got ${c.products}`);
  if (c.categories !== 24) errors.push(`expected 24 categories, got ${c.categories}`);
  if (c.colors !== 16) errors.push(`expected 16 colors, got ${c.colors}`);
  if (c.menus !== 4) errors.push(`expected 4 mega menus, got ${c.menus}`);
  for (const row of groupsPerMenu.rows) {
    if (Number(row.n) < 2) errors.push(`mega menu ${row.menu_id} has only ${row.n} groups (need >= 2)`);
  }
  if (c.sections !== 15) errors.push(`expected 15 homepage sections, got ${c.sections}`);
  if (c.heroSlides !== 3) errors.push(`expected 3 hero slides, got ${c.heroSlides}`);
  if (c.settings !== 6) errors.push(`expected 6 settings groups, got ${c.settings}`);
  if (c.pages !== 5) errors.push(`expected 5 CMS pages, got ${c.pages}`);
  if (c.orders !== 3) errors.push(`expected 3 orders, got ${c.orders}`);
  if (c.orderItems < 3) errors.push(`expected >= 3 order items, got ${c.orderItems}`);
  for (const row of eventsPerOrder.rows) {
    if (Number(row.n) < 1) errors.push(`order ${row.order_id} has no events`);
  }
  if (eventsPerOrder.rows.length !== 3) errors.push(`expected events for all 3 orders, got ${eventsPerOrder.rows.length}`);
  const soldOut = await pool.query<{ n: string }>(`SELECT count(*)::text AS n FROM products WHERE stock = 0`);
  if (Number(soldOut.rows[0].n) !== 3) errors.push(`expected exactly 3 sold-out products, got ${soldOut.rows[0].n}`);
  const featured = await pool.query<{ n: string }>(`SELECT count(*)::text AS n FROM products WHERE is_featured`);
  const best = await pool.query<{ n: string }>(`SELECT count(*)::text AS n FROM products WHERE is_best_seller`);
  if (Number(featured.rows[0].n) !== 12) errors.push(`expected 12 featured products, got ${featured.rows[0].n}`);
  if (Number(best.rows[0].n) !== 10) errors.push(`expected 10 best-seller products, got ${best.rows[0].n}`);

  if (errors.length) {
    console.error("\nSEED VERIFICATION FAILED:");
    for (const e of errors) console.error(`  ✗ ${e}`);
    process.exitCode = 1;
  } else {
    console.log("\n✓ seed verification passed — all assertions OK");
  }
}

run()
  .then(() => pool.end())
  .catch(async (err) => {
    console.error("seed failed:", err);
    await pool.end().catch(() => {});
    process.exit(1);
  });
