import { Fragment, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/actions/admin/session";

export const metadata: Metadata = { title: "Docs" };

/* ------------------------- small doc-only helpers ------------------------- */

/** Inline code chip for field / setting names. */
function C({ children }: { children: ReactNode }) {
  return (
    <code className="whitespace-nowrap border border-line bg-cream px-1.5 py-0.5 text-[12px] font-medium text-emerald-900">
      {children}
    </code>
  );
}

/** Admin-panel path rendered as a working link. */
function PathLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap text-[12px] font-medium text-emerald-900 underline decoration-gold-500/60 underline-offset-4 transition-colors hover:text-emerald-800 hover:decoration-gold-500"
    >
      {href}
    </Link>
  );
}

/** Gold callout — important notes. */
function Note({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 border border-gold-300 bg-gold-500/10 px-4 py-3 text-sm leading-relaxed text-ink">
      {children}
    </div>
  );
}

/** Amber callout — common-mistake warnings. */
function Warn({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
      {children}
    </div>
  );
}

/** Square-bullet list (brand style). */
function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5 text-sm leading-relaxed text-ink/90">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 bg-gold-500" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** One numbered chapter of the guide. */
function Chapter({
  id,
  no,
  title,
  children,
}: {
  id: string;
  no: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border border-line bg-white">
      <header className="border-b border-line px-5 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-500">
          অধ্যায় {no}
        </p>
        <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{title}</h2>
      </header>
      <div className="p-5 text-sm leading-relaxed text-ink/90">{children}</div>
    </section>
  );
}

/** Simple bordered table for the guide (Bangla text has no case — plain th). */
function DocTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-cream/95">
          <tr>
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap border-b border-line px-4 py-3 text-[11px] font-semibold tracking-[0.06em] text-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-white">
          {rows.map((row, i) => (
            <tr key={i} className="align-top transition-colors hover:bg-cream/50">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 leading-relaxed text-ink/90">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------ the page ------------------------------ */

const TOC = [
  { id: "overview", label: "হোমপেজ কীভাবে কাজ করে (মূল নিয়ম)" },
  { id: "sections", label: "হোমপেজের সেকশনগুলো ও তাদের শর্ত" },
  { id: "sources", label: "প্রোডাক্ট সোর্স — কোন সোর্স কোন শর্তে প্রোডাক্ট আনে" },
  { id: "best-seller", label: "Best Seller কখন কাজ করে (দুইটি পদ্ধতি)" },
  { id: "featured", label: "Featured কখন কাজ করে" },
  { id: "collections", label: "কালেকশন টাইপের নিয়ম" },
  { id: "sorting", label: "সর্টিং অপশন — কোনটা কী করে" },
  { id: "admin-map", label: "কোথায় কী নিয়ন্ত্রণ করবেন (অ্যাডমিন ম্যাপ)" },
  { id: "gotchas", label: "বিশেষ জ্ঞাতব্য (সহজে ভুল হয় যেখানে)" },
];

export default async function AdminDocsPage() {
  await requireAdminPage();

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-semibold text-ink">স্টোরফ্রন্ট গাইড</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
          হোমপেজের কোন সেকশনে কী দেখায়, কোন প্রোডাক্ট কোন শর্তে আসে (Best Seller, Featured,
          New Arrival ইত্যাদি) — এবং অ্যাডমিন প্যানেলের কোথায় কী নিয়ন্ত্রণ করতে হয়।
        </p>
      </div>

      {/* Table of contents */}
      <nav
        aria-label="সূচিপত্র"
        className="mb-8 border border-line bg-white p-5"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
          সূচিপত্র
        </p>
        <ol className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {TOC.map((item, i) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="group flex gap-2 text-ink/90 transition-colors hover:text-emerald-900"
              >
                <span className="text-gold-500">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="group-hover:underline group-hover:decoration-gold-500/60 group-hover:underline-offset-4">
                  {item.label}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-8">
        {/* ------------------------------ 01 ------------------------------ */}
        <Chapter id="overview" no="০১" title="হোমপেজ কীভাবে কাজ করে (মূল নিয়ম)">
          <Bullets
            items={[
              <>
                হোমপেজে কোনো সেকশন হার্ডকোড করা নেই — পুরো হোমপেজ ডাটাবেজের{" "}
                <C>homepage_sections</C> টেবিল থেকে তৈরি হয়।
              </>,
              <>
                শুধুমাত্র <b>Active</b> (<C>is_active = true</C>) সেকশনগুলো দেখায়, আর{" "}
                <b>Sort order</b> ছোট থেকে বড় অনুযায়ী উপর থেকে নিচে সাজানো হয়।
              </>,
              <>
                অ্যাডমিন প্যানেলের <PathLink href="/admin/content/homepage" /> পেজ থেকে
                সেকশন যোগ, সম্পাদনা, লুকানো বা উপর-নিচ করা যায় — পরিবর্তন সাথে সাথেই
                স্টোরে চলে যায়।
              </>,
              <>
                <b>প্রতিটি প্রোডাক্ট ফেচের সবসময় একটি শর্ত থাকে:</b> প্রোডাক্টটি Active (
                <C>is_active = true</C>) হতে হবে।
              </>,
              <>
                স্টক শূন্য (<C>stock = 0</C>) হলেও প্রোডাক্ট হোমপেজে দেখাতে থাকে —
                হোমপেজে কোনো স্টক-ফিল্টার নেই (বিস্তারিত অধ্যায় ০৯-এ)।
              </>,
            ]}
          />
        </Chapter>

        {/* ------------------------------ 02 ------------------------------ */}
        <Chapter id="sections" no="০২" title="হোমপেজের সেকশনগুলো ও তাদের শর্ত">
          <p className="mb-4">
            নিচের তালিকাটি ডিফল্ট (seed) অবস্থার — ক্রম ও নাম অ্যাডমিন প্যানেল থেকে
            যেকোনো সময় বদলানো যায়।
          </p>
          <DocTable
            head={["ক্রম", "সেকশন", "ফ্রন্টে কী দেখায়", "ডেটা কোথা থেকে / শর্ত"]}
            rows={[
              ["১", "Hero slideshow", "পূর্ণ-প্রস্থের ব্যানার স্লাইডার (ছবি + লেখা + বাটন)", <>
                <C>hero_slides</C> টেবিল — Active স্লাইড, sort order অনুযায়ী। ছবি না
                থাকলে সেই স্লাইড বাদ। ৬ সেকেন্ড পরপর অটো-স্লাইড (মাউস রাখলে থামে)।
                ডিফল্ট বাটন: “Shop Now” → <C>/collections/all</C>
              </>],
              ["২", "Notice strip", "৩টি সার্ভিস হাইলাইট (Fast Delivery, Cash on Delivery, Easy Returns)", <>
                সেকশন config থেকে সরাসরি (কোনো টেবিল নয়)। সর্বোচ্চ ৩টি; আইকন এই ৪টির
                মধ্যে সীমাবদ্ধ: truck / shield / headset / lock
              </>],
              ["৩", "Shop by Collection", "কালেকশন কার্ড (ছবি + নাম), ক্লিকে কালেকশন পেজ", <>
                <b>সব Active কালেকশন</b>, sort order অনুযায়ী; limit ডিফল্ট ৩টি। ⚠️ নাম
                “Featured” থাকলেও শুধু featured-টাইপ দেখায় না — <b>সব</b> active
                কালেকশন দেখায়
              </>],
              ["৪", "Shop by Category", "ক্যাটাগরির মোজাইক গ্রিড", <>
                Active টপ-লেভেল ক্যাটাগরি (সাব-ক্যাটাগরি গণনার জন্য থাকে), sort order +
                নাম অনুযায়ী; limit ডিফল্ট ৬টি
              </>],
              ["৫", "New Arrivals (ট্যাব: Bags / Watches / Ornaments / Men)", "ট্যাব-যুক্ত প্রোডাক্ট ক্যারোসেল", <>
                প্রতিটি ট্যাব নিজের ক্যাটাগরি থেকে <b>নতুন যোগ হওয়া আগে</b> (created_at
                নেওয়া বেশি) দেখায়; প্রতি ট্যাবে ডিফল্ট ১২টি
              </>],
              ["৬", "Best Sellers — “Our most-loved pieces this season”", "৮টি প্রোডাক্টের গ্রিড", <>
                Seed কনফিগার অনুযায়ী সোর্স = <C>best-sellers</C> কালেকশন → শর্ত:{" "}
                <C>is_best_seller = true</C> ফ্ল্যাগ, নতুন আগে (বিস্তারিত অধ্যায় ০৪)
              </>],
              ["৭", "Featured Bags (ট্যাব: All Bags)", "ট্যাব-যুক্ত ক্যারোসেল", <>
                <C>bags</C> ক্যাটাগরির active প্রোডাক্ট, নতুন আগে
              </>],
              ["৮", "Watches — Men & Women (ট্যাব: Men / Women)", "ট্যাব-যুক্ত ক্যারোসেল", <>
                <C>watches</C> ক্যাটাগরি + gender ফিল্টার — <b>Men</b> ট্যাবে{" "}
                <C>men</C> + <C>unisex</C>, <b>Women</b> ট্যাবে <C>women</C> +{" "}
                <C>unisex</C>
              </>],
              ["৯", "Men's Accessories (ট্যাব: All / Bracelets / Neck Chains / Belts)", "ট্যাব-যুক্ত ক্যারোসেল", <>
                প্রতি ট্যাব নিজ নিজ ক্যাটাগরি থেকে, নতুন আগে
              </>],
              ["১০", "Girls' Ornaments (ট্যাব: All / Earrings / Necklaces / Rings)", "ট্যাব-যুক্ত ক্যারোসেল", <>
                প্রতি ট্যাব নিজ নিজ ক্যাটাগরি থেকে, নতুন আগে
              </>],
              ["১১", "Promo banners", "২টি প্রমো ব্যানার কার্ড (The Bags Edit, The Men's Edit)", <>
                সেকশন config থেকে সরাসরি; সর্বোচ্চ ২টি দেখায়
              </>],
              ["১২", "Our House Lines (brands)", "ব্র্যান্ড টাইল, ক্লিকে ব্র্যান্ড-ফিল্টার করা লিস্টিং", <>
                <C>brands</C> টেবিল — Active ব্র্যান্ড, sort order অনুযায়ী
              </>],
              ["১৩", "Trust badges", "৪টি বিশ্বাস-ব্যাজের সারি", <>
                Settings → <b>Trust badges</b> ট্যাব থেকে; ঠিক ৪টি ব্যাজ রাখতে হয়
              </>],
              ["১৪", "Newsletter — “Join the Zevar Circle”", "ইমেইল সাবস্ক্রাইব ব্যান্ড", <>
                Seed-এ <b>বন্ধ</b> রাখা হয়েছে (<C>is_active = false</C>)। চালু করতে{" "}
                <PathLink href="/admin/content/homepage" /> থেকে Visible করুন
              </>],
              ["১৫", "Visit the Showroom", "শোরুমের ঠিকানা, ফোন, ইমেইল, সময়সূচি + Google Map", <>
                Settings → <b>General</b> (ঠিকানা/ফোন/ইমেইল/Google Map link) + সেকশন
                config-এর সময়সূচি। Map tile-এ নতুন link বসাতে চাইলে “Google Map link”
                ফিল্ডে আপনার share link বসান
              </>],
            ]}
          />
          <Note>
            <b>খালি সেকশন নিজে থেকেই লুকিয়ে যায়:</b> কোনো ট্যাবে প্রোডাক্ট না থাকলে সেই
            ট্যাব বাদ যায়; সব ট্যাব খালি হলে পুরো সেকশন বাদ। কালেকশন / ব্র্যান্ড / হিরো
            স্লাইড একটাও না থাকলে সেই সেকশন দেখায় না। কোনো সেকশন দেখা না গেলে আগে
            দেখুন এটি Active কি না এবং তার ডেটা খালি কি না।
          </Note>
        </Chapter>

        {/* ------------------------------ 03 ------------------------------ */}
        <Chapter
          id="sources"
          no="০৩"
          title="প্রোডাক্ট সোর্স — কোন সোর্স কোন শর্তে প্রোডাক্ট আনে"
        >
          <p className="mb-4">
            Product grid ও ট্যাব-যুক্ত সেকশনে প্রতিটি সোর্সের একটি করে “type” থাকে
            (অ্যাডমিনের ভাষায় <b>Best sellers / New arrivals / Category / Collection</b>)।
            প্রতিটির নিয়ম:
          </p>
          <DocTable
            head={["সোর্স টাইপ", "কোন প্রোডাক্ট আসে", "সাজানোর নিয়ম"]}
            rows={[
              [<>Category</>, <>
                ওই ক্যাটাগরি + তার <b>সাব-ক্যাটাগরির</b> সব active প্রোডাক্ট
              </>, "নতুন যোগ হওয়া আগে (created_at বেশি → কম)"],
              [<>Collection</>, <>
                কালেকশনের <b>টাইপ</b> অনুযায়ী শর্ত প্রযোজ্য হয় (অধ্যায় ০৬ দেখুন)
              </>, "টাইপভেদে আলাদা (অধ্যায় ০৬)"],
              [<>Best sellers</>, <>
                সব active প্রোডাক্ট — <b>কোনো ফ্ল্যাগ লাগে না</b>
              </>, <>
                বিক্রির সংখ্যা (<C>sales_count</C>) বেশি → কম; সমান হলে নতুন আগে
              </>],
              [<>New arrivals</>, "সব active প্রোডাক্ট", "নতুন যোগ হওয়া আগে"],
            ]}
          />
          <Note>
            <b>ট্যাব-যুক্ত সেকশনে</b> চাইলে অতিরিক্ত <b>Audience (gender)</b> ফিল্টার
            দেওয়া যায় — Men বাছলে <C>men</C> + <C>unisex</C>, Women বাছলে{" "}
            <C>women</C> + <C>unisex</C> প্রোডাক্ট আসে। প্রতি ট্যাবে সর্বোচ্চ ২৪টি
            প্রোডাক্ট রাখা যায়।
          </Note>
        </Chapter>

        {/* ------------------------------ 04 ------------------------------ */}
        <Chapter id="best-seller" no="০৪" title="Best Seller কখন কাজ করে (দুইটি পদ্ধতি)">
          <p className="mb-4">
            “Best Seller” নামটি এই প্রজেক্টে <b>দুইভাবে</b> কাজ করে — দুটো সম্পূর্ণ
            আলাদা পদ্ধতি:
          </p>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="border border-line bg-cream/40 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-500">
                পদ্ধতি ক — ফ্ল্যাগ (ম্যানুয়াল)
              </p>
              <div className="mt-3">
                <Bullets
                  items={[
                    <>
                      হোমপেজের <b>“Best Sellers” গ্রিড</b> (সেকশন ৬) আসলে{" "}
                      <C>best-sellers</C> <b>কালেকশন</b> ব্যবহার করে।
                    </>,
                    <>
                      কালেকশনের টাইপ <C>bestseller</C> হলে একমাত্র শর্ত: প্রোডাক্টের{" "}
                      <C>is_best_seller</C> ফ্ল্যাগ <b>ON</b> থাকতে হবে।
                    </>,
                    <>
                      ফ্ল্যাগ দেওয়া হয়: <PathLink href="/admin/products" /> → প্রোডাক্ট
                      এডিট ফর্মে <b>“Shown in best-seller rails”</b> টগল; অথবা CSV
                      import-এর <C>isBestSeller</C> কলাম।
                    </>,
                    <>
                      একই শর্তে <C>/collections/best-sellers</C> পেজও চলে। একাধিক
                      প্রোডাক্ট হলে <b>নতুন যোগ হওয়া আগে</b> দেখায়।
                    </>,
                  ]}
                />
              </div>
            </div>

            <div className="border border-line bg-cream/40 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-500">
                পদ্ধতি খ — বিক্রির সংখ্যা (স্বয়ংক্রিয়)
              </p>
              <div className="mt-3">
                <Bullets
                  items={[
                    <>
                      সেকশন/ট্যাবের সোর্স টাইপ <b>“Best sellers”</b> বাছলে প্রোডাক্ট আসে{" "}
                      <C>sales_count</C> (মোট বিক্রির সংখ্যা) অনুযায়ী — <b>কোনো ফ্ল্যাগ
                      লাগে না</b>।
                    </>,
                    <>
                      <C>sales_count</C> বাড়ে <b>শুধু চেকআউট সম্পন্ন হলে</b> — প্রতিটি
                      আইটেমের quantity যোগ হয়। অ্যাডমিন এডিট বা CSV-তে এটি বদলানো
                      যায় না।
                    </>,
                    <>
                      প্রোডাক্ট ডিটেইল পেজের <b>“Related products”</b>-ও একইভাবে{" "}
                      <C>sales_count</C> অনুযায়ী আসে (একই ক্যাটাগরির ভেতর থেকে)।
                    </>,
                    <>
                      ফুটারের “Best Sellers” লিংক = <C>/collections/all?sort=best-selling</C>{" "}
                      — একই বিক্রির-সংখ্যা সাজানো।
                    </>,
                  ]}
                />
              </div>
            </div>
          </div>

          <Note>
            <b>কোনটা কখন ব্যবহার করবেন?</b> Best Sellers-এ <b>নির্দিষ্ট প্রোডাক্ট</b>{" "}
            দেখাতে চাইলে পদ্ধতি ক (প্রোডাক্টে ফ্ল্যাগ ON করুন)। আর <b>সত্যিই বেশি
            বিক্রি হওয়া</b> প্রোডাক্ট অটোমেটিক দেখাতে চাইলে পদ্ধতি খ (সোর্স টাইপ Best
            sellers)।
          </Note>
        </Chapter>

        {/* ------------------------------ 05 ------------------------------ */}
        <Chapter id="featured" no="০৫" title="Featured কখন কাজ করে">
          <Bullets
            items={[
              <>
                ফ্ল্যাগ: প্রোডাক্ট এডিট ফর্মে (<PathLink href="/admin/products" />){" "}
                <b>“Shown in featured collections”</b> টগল = <C>is_featured</C>; CSV
                import-এ <C>isFeatured</C> কলাম।
              </>,
              <>
                টাইপ <C>featured</C> কালেকশন (যেমন <C>/collections/featured</C>) শুধু{" "}
                <C>is_featured = true</C> প্রোডাক্ট দেখায় — ফ্ল্যাগ ON প্রোডাক্টগুলো
                আগে, তারপর নতুন আগে।
              </>,
              <>
                <b>সব লিস্টিং পেজের ডিফল্ট সর্টিং “Featured”</b> — মানে ফ্ল্যাগ ON থাকা
                প্রোডাক্ট লিস্টের একদম উপরে উঠে আসে।
              </>,
              <>
                প্রোডাক্ট লিস্ট ও CSV export-এ ফ্ল্যাগটি badge/কলাম হিসেবে দেখা যায়।
              </>,
            ]}
          />
          <Warn>
            <b>সাবধান:</b> হোমপেজের “Shop by Collection” সেকশনের নাম দেখে ভুল করবেন
            না — ওটি “featured কালেকশন” দেখায় না, বরং <b>সব active কালেকশন</b> দেখায়
            (sort order অনুযায়ী প্রথম কয়েকটি)।
          </Warn>
        </Chapter>

        {/* ------------------------------ 06 ------------------------------ */}
        <Chapter id="collections" no="০৬" title="কালেকশন টাইপের নিয়ম">
          <p className="mb-4">
            প্রতিটি কালেকশনের একটি টাইপ থাকে (<PathLink href="/admin/collections" />),
            আর টাইপই ঠিক করে কালেকশনে কোন প্রোডাক্ট আসবে:
          </p>
          <DocTable
            head={["টাইপ", "শর্ত — কোন প্রোডাক্ট আসবে", "উদাহরণ (ডিফল্ট)"]}
            rows={[
              [<>manual</>, <>
                শুধু যেসব প্রোডাক্ট কালেকশনে <b>ম্যানুয়ালি যোগ</b> করা হয়েছে;
                কালেকশনের ভেতরের sort order অনুযায়ী সাজানো
              </>, "Editor's Picks"],
              [<>new</>, "বাড়তি কোনো শর্ত নেই — নতুন যোগ হওয়া আগে", "New Arrivals"],
              [<>bestseller</>, <>
                <C>is_best_seller = true</C> ফ্ল্যাগযুক্ত প্রোডাক্ট
              </>, "Best Sellers"],
              [<>featured</>, <>
                <C>is_featured = true</C> ফ্ল্যাগযুক্ত প্রোডাক্ট
              </>, "Featured"],
              [<>sale</>, <>
                <C>compare_price &gt; price</C> — অর্থাৎ যেসব প্রোডাক্টে কাটা দাম
                (compare price) আসল দামের চেয়ে বেশি দেওয়া আছে
              </>, "Sale"],
              [<>category</>, <>
                কালেকশনে বাছাই করা নির্দিষ্ট ক্যাটাগরির সব active প্রোডাক্ট
              </>, "—"],
            ]}
          />
          <Note>
            <b>Sale ব্যাজও একই শর্তে:</b> প্রোডাক্টের compare price &gt; price থাকলেই
            কার্ডে ছাড়ের ব্যাজ দেখায় — আলাদা কিছু করতে হয় না।
          </Note>
        </Chapter>

        {/* ------------------------------ 07 ------------------------------ */}
        <Chapter id="sorting" no="০৭" title="সর্টিং অপশন — কোনটা কী করে">
          <p className="mb-4">
            কাস্টমার লিস্টিং পেজে (কালেকশন / সার্চ) এই সর্টগুলো দেখতে পায়:
          </p>
          <DocTable
            head={["অপশন (কাস্টমার যা দেখে)", "ভেতরে যা হয়"]}
            rows={[
              ["Featured (ডিফল্ট)", <>
                <C>is_featured</C> ON প্রোডাক্ট আগে → তারপর নতুন যোগ হওয়া আগে
              </>],
              ["Best selling", <>
                <C>sales_count</C> বেশি থেকে কম → সমান হলে নতুন আগে
              </>],
              ["Newest / Oldest", "যোগ হওয়ার তারিখ অনুযায়ী (নতুন/পুরনো আগে)"],
              ["Price low–high / high–low", "দাম অনুযায়ী বাড়ুন/কমুন"],
              ["A–Z / Z–A", "নামের বর্ণানুক্রম"],
            ]}
          />
          <p className="mt-4">
            প্রতি পেজে ২৪টি প্রোডাক্ট দেখায়। লিস্টিং-এ কাস্টমার চাইলে ব্র্যান্ড, দাম,
            availability (স্টক আছে/নেই) দিয়েও ফিল্টার করতে পারে।
          </p>
        </Chapter>

        {/* ------------------------------ 08 ------------------------------ */}
        <Chapter id="admin-map" no="০৮" title="কোথায় কী নিয়ন্ত্রণ করবেন (অ্যাডমিন ম্যাপ)">
          <DocTable
            head={["কী বদলাতে চান", "কোথায় যাবেন"]}
            rows={[
              ["হোমপেজ সেকশন যোগ / এডিট / লুকানো / ক্রম বদল", <PathLink key="homepage" href="/admin/content/homepage" />],
              ["হিরো ব্যানার স্লাইড (ছবি, লেখা, বাটন)", <PathLink key="hero" href="/admin/content/hero" />],
              ["হেডারের উপরের চলমান ঘোষণা বার (সর্বোচ্চ ৬টি বার্তা, ৩–৩০ সেকেন্ড গতি)", <PathLink key="announcement" href="/admin/content/announcement" />],
              ["মেগা মেনু", <PathLink key="mega" href="/admin/content/mega-menus" />],
              ["প্রোডাক্টের Best Seller / Featured ফ্ল্যাগ", <PathLink key="products" href="/admin/products" />],
              ["কালেকশন ও তার টাইপ / ভেতরের প্রোডাক্ট", <PathLink key="collections" href="/admin/collections" />],
              ["ক্যাটাগরি (হোমপেজের Shop by Category এখান থেকেই আসে)", <PathLink key="categories" href="/admin/categories" />],
              ["Trust badges (হোমপেজের ৪-ব্যাজ সারি)", <Fragment key="trust"><PathLink href="/admin/settings" /> (Trust badges ট্যাব)</Fragment>],
              ["ফুটারের নিউজলেটার ব্যান্ড অন/অফ", <Fragment key="footer"><PathLink href="/admin/settings" /> (Footer ট্যাব → “Show footer newsletter band”)</Fragment>],
              ["ঠিকানা / ফোন / ইমেইল (Showroom সেকশনে দেখায়)", <Fragment key="general"><PathLink href="/admin/settings" /> (General ট্যাব)</Fragment>],
            ]}
          />
        </Chapter>

        {/* ------------------------------ 09 ------------------------------ */}
        <Chapter id="gotchas" no="০৯" title="বিশেষ জ্ঞাতব্য (সহজে ভুল হয় যেখানে)">
          <Bullets
            items={[
              <>
                <b>স্টক শূন্য হলেও হোমপেজে প্রোডাক্ট দেখাতে থাকে</b> — হোমপেজে শুধু{" "}
                <C>is_active</C> ফিল্টার আছে, স্টক-ফিল্টার নেই। প্রোডাক্ট লুকাতে চাইলে
                সেটি inactive করুন; স্টক শূন্য হলে শুধু কার্টে যেতে আটকায়।
              </>,
              <>
                <b>নিউজলেটার দুই জায়গায়, দুইটি আলাদা স্যুইচ:</b> ① হোমপেজ সেকশন (
                <PathLink href="/admin/content/homepage" /> — বর্তমানে বন্ধ), ② ফুটার
                ব্যান্ড (<PathLink href="/admin/settings" /> → Footer ট্যাব)। একটা
                বন্ধ রাখলেও অন্যটা চালু থাকতে পারে।
              </>,
              <>
                <b>“Shop by Collection” সব active কালেকশন দেখায়</b> — featured-টাইপ
                ফিল্টার নয়; কোন কালেকশন আগে দেখাবে তা কালেকশনের sort order ঠিক করে।
              </>,
              <>
                <b>sales_count অ্যাডমিনে বদলানো যায় না</b> — শুধু সফল চেকআউটে
                স্বয়ংক্রিয়ভাবে বাড়ে (প্রতি আইটেমের quantity অনুযায়ী)।
              </>,
              <>
                <b>Best Seller-এর দুই পদ্ধতি গুলিয়ে ফেলবেন না</b> — ফ্ল্যাগ (ম্যানুয়াল)
                বনাম বিক্রির সংখ্যা (স্বয়ংক্রিয়)। বিস্তারিত অধ্যায় ০৪।
              </>,
              <>
                <b>হেডার, ফুটার, ঘোষণা বার, কার্ট ড্রয়ার সেকশন সিস্টেমের বাইরে</b> —
                এগুলো সব স্টোর পেজে দেখায় এবং Settings ও Content মেনু থেকে
                নিয়ন্ত্রিত হয়, হোমপেজ ম্যানেজার দিয়ে নয়।
              </>,
              <>
                <b>কারেন্সি পুরো সাইটে টাকা (৳), পূর্ণসংখ্যায়</b> — দামে দশমিক রাখার
                দরকার নেই।
              </>,
            ]}
          />
        </Chapter>
      </div>
    </div>
  );
}
