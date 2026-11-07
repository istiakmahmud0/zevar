/**
 * Downloads curated Unsplash demo imagery for the Zevar storefront.
 *
 * Run:            pnpm db:images
 * Requirements:   Node >= 18 (global fetch), sharp (already a dependency)
 *
 * - Manifest of { url, out } pairs; every Unsplash photo id below was verified
 *   against images.unsplash.com AND visually audited at authoring time, so
 *   every product shot actually shows a bag / watch / piece of jewellery.
 * - Concurrency <= 6, redirect-following fetch, 20s timeout per file.
 * - On any failure an elegant placeholder is generated with sharp
 *   (#F0F5F2 background, centred "ZEVAR" wordmark in #C6A15B) and the run continues.
 * - Also generates the 4 house-brand logo SVGs into public/brands/.
 * - Prints a JSON manifest of files written + a summary (downloaded / placeholder).
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");

const U = (id, params) => `https://images.unsplash.com/photo-${id}?${params}`;
const PRODUCT_PARAMS = "w=1200&q=80&fm=webp";

/* ------------------------------------------------------------------ */
/* Curated photo pools (visually audited; ordered: highest-confidence  */
/* first — seed.ts relies on bag-01… being the safest picks).          */
/* ------------------------------------------------------------------ */

const BAG_PHOTOS = [
  "1584917865442-de89df76afd3", // red leather handbag, top handle
  "1559563458-527698bf5295", // red handbag on post
  "1591561954557-26941169b49e", // woman holding beige handbag
  "1575032617751-6ddec2089882", // burgundy crossbody held in hand
  "1491637639811-60e2756cc1c7", // olive canvas backpack outdoors
  "1548036328-c9fa89d128fa", // black leather handbag
  "1547949003-9792a18a2601", // tan leather bag
  "1553062407-98eeb64c6a62", // brown leather bag on hook
  "1564222256577-45e728f2c611", // handbag product
  "1564422170194-896b89110ef8", // handbag product
  "1564422167509-4f8763ff046e", // handbag product
  "1577733975197-3b950ca5cabe", // leather bag
  "1563904092230-7ec217b65fe2", // woven tote
  "1566150905458-1bf1fc113f0d", // black mini bag
  "1590874103328-eac38a683ce7", // orange leather + wicker bag
  "1564222195116-8a74a96b2c8c", // black clutch, gold chain
  "1598532163257-ae3c6b2524b6", // brown woven leather handbag
  "1575844264771-892081089af5", // hiking backpack outdoors
  "1585916420730-d7f95e942d43", // black technical backpack
  "1614179689702-355944cd0918", // crossbody bag
  "1622560480605-d83c853bc5c3", // tan leather satchel
  "1544022613-e87ca75a784a", // tan quilted shoulder bag
  "1515372039744-b8f02a3ae446", // white handbag on marble
  "1595777457583-95e059d581b8", // woman with crossbody bag
  "1520903920243-00d872a2d1c9", // tan shoulder bag on woman
  "1605733513597-a8f8341084e6", // green handbag product
  "1597350584914-55bb62285896", // black mini bag held
  "1587563871167-1ee9c731aefb", // black handbag product
  "1535043934128-cf0b28d52f95", // black croc-embossed bag
  "1579718091289-38794781a3c5", // red & grey backpack on table
  "1628149455678-16f37bc392f4", // hand holding striped leather handbag
  "1637227309682-719d423f0054", // mint green saddle bag
];

const WATCH_PHOTOS = [
  "1524592094714-0f0654e20314", // silver chronograph on dark
  "1523275335684-37898b6baf30", // classic silver watch
  "1523170335258-f5ed11844a49", // watch on navy
  "1546868871-7041f2a55e12", // smart watch
  "1522312346375-d1a52e2b99b3", // classic watch on wood
  "1533139502658-0198f920d8e8", // watch movement macro
  "1539874754764-5a96559165b0", // rose gold watch on teal velvet
  "1614164185128-e4ec99c436d7", // smart watch on wrist
  "1622434641406-a158123450f9", // smart watch on stand
  "1524805444758-089113d48a6d", // rose gold watch on wrist
  "1509048191080-d2984bad6ae5", // gold watch on tan leather
  "1434056886845-dac89ffe9b56", // movement macro
  "1547996160-81dfa63595aa", // watch macro
  "1587836374828-4dbafa94cf0e", // white watch on grey
  "1579586337278-3befd40fd17a", // watch on dark
  "1526045431048-f857369baa09", // leather strap detail
  "1548171915-e79a380a2a4b", // luxury watch macro
  "1655693487677-683764e20c08", // silver watch close-up
  "1508685096489-7aacd43bd3b1", // watch on wrist
  "1720665977720-6a4b93638645", // watch product
  "1531346878377-a5be20888e57", // man in suit checking wristwatch
  "1556228578-8c89e6adf883", // brown leather strap watch
  "1590658268037-6bf12165a8df", // two minimal watches on wood
  "1434494878577-86c23bcb06b9", // smartwatch on wrist
];

const ORNAMENT_PHOTOS = [
  "1599643478518-a784e5dc4c8f", // gold jewellery on dark
  "1515562141207-7a88fb7ce338", // silver diamond ring
  "1605100804763-247f67b3557e", // rings on hand
  "1611591437281-460bfbe1220a", // jewellery flat-lay
  "1596944924616-7b38e7cfac36", // gold jewellery set
  "1602173574767-37ac01994b2a", // gold necklace with earrings
  "1535632066927-ab7c9ab60908", // gold ring macro
  "1617038260897-41a1f14a8ca0", // chandelier gold earrings
  "1503387762-592deb58ef4e", // gold earrings
  "1620656798579-1984d9e87df7", // rings
  "1608248543803-ba4f8c70ae0b", // gold bangles
  "1515377905703-c4788e51af15", // woman wearing necklace
  "1499209974431-9dddcece7f88", // woman wearing jewellery
  "1601924994987-69e26d50dc26", // pearl jewellery
  "1600003014755-ba31aa59c4b6", // diamond ring
  "1605106702734-205df224ecce", // rings on flowers
  "1596464716127-f2a82984de30", // gold jewellery
  "1610701596007-11502861dcfa", // earrings
  "1618403088890-3d9ff6f4c8b1", // jewellery on linen
  "1611085583191-a3b181a88401", // gold hoop earring macro
  "1630019852942-f89202989a59", // earrings with blue glass hearts
  "1631097969294-c38afba59496", // hand holding gold necklace
  "1611652022419-a9419f74343d", // gold bracelets on wrist
  "1543294001-f7cd5d7fb516", // gold bangles
  "1601121141461-9d6647bca1ed", // gold bangles
  "1635767798638-3e25273a8236", // layered necklaces on collarbones
  "1569388330292-79cc1ec67270", // layered necklaces on beige linen
  "1606800052052-a08af7148866", // hand with gold rings on flowers
  "1602751584552-8ba73aad10e1", // assorted hair clips and pins
  "1626954079979-ec4f7b05e032", // woman wearing star hair clips
  "1564349446548-5f0f93728b6f", // woven bracelets
  "1599839619722-39751411ea63", // gold jewellery on fabric
  "1600166898405-da9535204843", // necklace on beige fabric
  "1556656793-08538906a9f8", // gold rings close-up
  "1527864550417-7fd91fc51a46", // necklace on beige fabric
  "1587829741301-dc798b83add3", // pearl jewellery
  "1598033129183-c4f50c736f10", // gold hoop earring macro
  "1633934542430-0905ccb5f050", // pairs of earrings
  "1611107683227-e9060eccd846", // gold hoop on fabric
  "1589128777073-263566ae5e4d", // ring set
  "1504432842672-1a79f78e4084", // silver ring macro
  "1594040226829-7f251ab46d80", // rings on brown fabric
  "1526047932273-341f2a7631f9", // minimal pearl ring
  "1506630448388-4e683c67ddb0", // gold necklaces hanging
  "1601544737793-0d21af535968", // engraved pendant keychain
  "1603561591411-07134e71a2a9", // rose gold ring with pink gem
  "1603561596112-0a132b757442", // pink gemstone ring
  "1617038220319-276d3cfab638", // gold hoops and ring on fabric
];

/* ------------------------------------------------------------------ */
/* Manifest                                                            */
/* ------------------------------------------------------------------ */

const pad = (n) => String(n).padStart(2, "0");

const manifest = [];

// Product imagery (1200w webp, displayed at 4:5)
BAG_PHOTOS.forEach((id, i) =>
  manifest.push({ url: U(id, PRODUCT_PARAMS), out: `products/bag-${pad(i + 1)}.webp`, w: 1200, h: 1500 })
);
WATCH_PHOTOS.forEach((id, i) =>
  manifest.push({ url: U(id, PRODUCT_PARAMS), out: `products/watch-${pad(i + 1)}.webp`, w: 1200, h: 1500 })
);
ORNAMENT_PHOTOS.forEach((id, i) =>
  manifest.push({ url: U(id, PRODUCT_PARAMS), out: `products/orn-${pad(i + 1)}.webp`, w: 1200, h: 1500 })
);

// Hero slides (2000w)
manifest.push({ url: U("1584917865442-de89df76afd3", "w=2000&q=80&fm=webp"), out: "hero/hero-01.webp", w: 2000, h: 1100 });
manifest.push({ url: U("1483985988355-763728e1935b", "w=2000&q=80&fm=webp"), out: "hero/hero-02.webp", w: 2000, h: 1100 });
manifest.push({ url: U("1515377905703-c4788e51af15", "w=2000&q=80&fm=webp"), out: "hero/hero-03.webp", w: 2000, h: 1100 });

// Promo banners (1600w)
manifest.push({ url: U("1553062407-98eeb64c6a62", "w=1600&q=80&fm=webp"), out: "banners/bags.webp", w: 1600, h: 900 });
manifest.push({ url: U("1509048191080-d2984bad6ae5", "w=1600&q=80&fm=webp"), out: "banners/watches.webp", w: 1600, h: 900 });
manifest.push({ url: U("1602173574767-37ac01994b2a", "w=1600&q=80&fm=webp"), out: "banners/jewelry.webp", w: 1600, h: 900 });
manifest.push({ url: U("1441986300917-64674bd600d8", "w=1600&q=80&fm=webp"), out: "banners/sale.webp", w: 1600, h: 900 });
manifest.push({ url: U("1445205170230-053b83016050", "w=1600&q=80&fm=webp"), out: "banners/new-arrivals.webp", w: 1600, h: 900 });
manifest.push({ url: U("1496747611176-843222e1e57c", "w=1600&q=80&fm=webp"), out: "banners/gift.webp", w: 1600, h: 900 });

// Category tiles (900w)
const CATEGORY_TILES = [
  ["bags", "1575032617751-6ddec2089882"], // burgundy bag held in hand
  ["ladies-handbags", "1584917865442-de89df76afd3"], // red leather handbag
  ["shoulder-bags", "1590874103328-eac38a683ce7"], // orange leather bag
  ["tote-bags", "1563904092230-7ec217b65fe2"], // woven tote
  ["crossbody-bags", "1598532163257-ae3c6b2524b6"], // brown woven handbag
  ["clutch-bags", "1564222195116-8a74a96b2c8c"], // black clutch, gold chain
  ["backpacks", "1491637639811-60e2756cc1c7"], // olive backpack
  ["watches", "1523170335258-f5ed11844a49"], // watch on navy
  ["mens-watches", "1524592094714-0f0654e20314"], // silver chronograph
  ["womens-watches", "1539874754764-5a96559165b0"], // rose gold watch
  ["casual-watches", "1587836374828-4dbafa94cf0e"], // white watch on grey
  ["luxury-watches", "1524805444758-089113d48a6d"], // rose gold on wrist
  ["girls-ornaments", "1599643478518-a784e5dc4c8f"], // gold jewellery on dark
  ["earrings", "1617038260897-41a1f14a8ca0"], // chandelier earrings
  ["necklaces", "1631097969294-c38afba59496"], // hand holding gold necklace
  ["rings", "1515562141207-7a88fb7ce338"], // silver diamond ring
  ["bracelets", "1543294001-f7cd5d7fb516"], // gold bangles
  ["hair-accessories", "1602751584552-8ba73aad10e1"], // hair clips and pins
];
for (const [slug, id] of CATEGORY_TILES) {
  manifest.push({ url: U(id, "w=900&q=80&fm=webp"), out: `categories/${slug}.webp`, w: 900, h: 1125 });
}

/* ------------------------------------------------------------------ */
/* Placeholder generator (sharp)                                       */
/* ------------------------------------------------------------------ */

async function makePlaceholder(relPath, w, h) {
  const label = "ZEVAR";
  const fontSize = Math.round(Math.min(w, h) / 9);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect width="100%" height="100%" fill="#F0F5F2"/>
  <line x1="${w / 2 - fontSize * 1.6}" y1="${h / 2 + fontSize * 0.35}" x2="${w / 2 + fontSize * 1.6}" y2="${h / 2 + fontSize * 0.35}" stroke="#C6A15B" stroke-width="1.5"/>
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle"
        font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}"
        letter-spacing="${Math.round(fontSize * 0.18)}" fill="#C6A15B">${label}</text>
</svg>`;
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 90 }).toBuffer();
  await writeFile(path.join(PUBLIC, relPath), buf);
}

/* ------------------------------------------------------------------ */
/* Brand logos (generated SVG wordmarks)                               */
/* ------------------------------------------------------------------ */

function brandSvg(initials, wordmark) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96">
  <rect width="360" height="96" fill="#F0F5F2"/>
  <circle cx="52" cy="48" r="26" fill="none" stroke="#0B3C2E" stroke-width="1.5"/>
  <text x="52" y="49" text-anchor="middle" dominant-baseline="middle"
        font-family="Georgia, serif" font-size="22" fill="#0B3C2E">${initials}</text>
  <text x="96" y="49" dominant-baseline="middle"
        font-family="Georgia, serif" font-size="20" letter-spacing="3" fill="#0B3C2E">${wordmark}</text>
  <line x1="96" y1="66" x2="330" y2="66" stroke="#C6A15B" stroke-width="1"/>
</svg>`;
}

const BRANDS = [
  ["zevar-signature.svg", "ZS", "Zevar Signature"],
  ["zevar-atelier.svg", "ZA", "Zevar Atelier"],
  ["z-classic.svg", "ZC", "Z Classic"],
  ["zevar-time.svg", "ZT", "Zevar Time"],
];

/* ------------------------------------------------------------------ */
/* Downloader                                                          */
/* ------------------------------------------------------------------ */

const CONCURRENCY = 6;
const TIMEOUT_MS = 20_000;

async function downloadOne(entry) {
  const dest = path.join(PUBLIC, entry.out);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(entry.url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "zevar-demo-assets/1.0" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) throw new Error(`not an image (${type || "no type"})`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2048) throw new Error(`suspiciously small (${buf.length} bytes)`);
    await writeFile(dest, buf);
    return { ...entry, status: "downloaded", bytes: buf.length };
  } catch (err) {
    try {
      await makePlaceholder(entry.out, entry.w, entry.h);
      return { ...entry, status: "placeholder", error: String(err.message || err) };
    } catch (perr) {
      return { ...entry, status: "failed", error: `${err.message} / placeholder: ${perr.message}` };
    }
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const dirs = ["products", "hero", "banners", "categories", "brands"];
  for (const d of dirs) await mkdir(path.join(PUBLIC, d), { recursive: true });

  const results = [];
  const queue = [...manifest];
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const entry = queue.shift();
      const r = await downloadOne(entry);
      results.push(r);
      const tag = r.status === "downloaded" ? "ok  " : r.status === "placeholder" ? "ph  " : "FAIL";
      console.log(`[${tag}] ${r.out}${r.error ? `  (${r.error})` : ""}`);
    }
  });
  await Promise.all(workers);

  for (const [file, initials, wordmark] of BRANDS) {
    await writeFile(path.join(PUBLIC, "brands", file), brandSvg(initials, wordmark));
    results.push({ out: `brands/${file}`, status: "generated", bytes: 0 });
  }

  const downloaded = results.filter((r) => r.status === "downloaded");
  const placeholders = results.filter((r) => r.status === "placeholder");
  const failed = results.filter((r) => r.status === "failed");

  console.log("\n---- files written (JSON manifest) ----");
  console.log(JSON.stringify(results.map(({ out, status }) => ({ out, status })), null, 0));
  console.log("\n---- summary ----");
  console.log(`total:       ${results.length}`);
  console.log(`downloaded:  ${downloaded.length}`);
  console.log(`placeholder: ${placeholders.length}`);
  console.log(`generated:  ${results.filter((r) => r.status === "generated").length}`);
  console.log(`failed:      ${failed.length}`);
  if (placeholders.length) {
    console.log("placeholders:", placeholders.map((p) => p.out).join(", "));
  }
  if (failed.length) {
    console.error("FAILED:", failed.map((f) => `${f.out} (${f.error})`).join(", "));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("download-images failed:", err);
  process.exit(1);
});
