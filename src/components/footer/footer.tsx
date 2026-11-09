import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import type { SiteSettings } from "@/lib/settings";
import { NewsletterForm } from "./newsletter-form";

/* Fallback link columns when the admin has not configured any yet. */
const FALLBACK_COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All Products", url: "/collections/all" },
      { label: "New Arrivals", url: "/collections/all?sort=newest" },
      { label: "Best Sellers", url: "/collections/all?sort=best-selling" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact Us", url: "/contact" },
      { label: "Track Order", url: "/track-order" },
      { label: "My Account", url: "/account" },
      { label: "Wishlist", url: "/wishlist" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Privacy Policy", url: "/pages/privacy-policy" },
      { label: "Terms of Service", url: "/pages/terms-of-service" },
    ],
  },
];

function SocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center border border-white/25 text-white/70 transition-colors hover:border-gold-300 hover:text-gold-300"
    >
      {children}
    </a>
  );
}

/** Emerald site footer: newsletter band, link columns, payment strip, bottom bar. */
export function Footer({ settings }: { settings: SiteSettings }) {
  const { general, footer, payment } = settings;
  const columns = footer.columns.length > 0 ? footer.columns : FALLBACK_COLUMNS;

  const paymentChips: { label: string; borderColor: string }[] = [];
  if (payment.cod.enabled) {
    paymentChips.push({ label: "Cash on Delivery", borderColor: "rgba(255,255,255,0.3)" });
  }
  if (payment.bkash.enabled) {
    paymentChips.push({ label: "bKash", borderColor: "#E2136E" });
  }
  if (payment.nagad.enabled) {
    paymentChips.push({ label: "Nagad", borderColor: "#F6921E" });
  }
  paymentChips.push({ label: "VISA", borderColor: "rgba(255,255,255,0.3)" });
  paymentChips.push({ label: "Mastercard", borderColor: "rgba(255,255,255,0.3)" });

  return (
    <footer className="bg-emerald-900 text-white">
      {/* newsletter band — optional via Settings → Footer */}
      {footer.showNewsletter ? (
        <div className="border-b border-white/10">
          <div className="container-x flex flex-col items-center gap-8 py-12 text-center lg:flex-row lg:justify-between lg:text-left">
            <div>
              <h2 className="font-serif text-3xl font-medium sm:text-4xl">Join the Zevar Circle</h2>
              <p className="mt-2 text-sm text-white/60">
                Be the first to see new arrivals, private sales and styling notes.
              </p>
            </div>
            <NewsletterForm className="flex justify-center" />
          </div>
        </div>
      ) : null}

      {/* brand + link columns */}
      <div className="container-x flex flex-wrap gap-x-10 gap-y-12 py-14">
        <div className="w-full max-w-xs">
          <Link href="/" className="inline-flex flex-col leading-none" aria-label="Zevar by Zahid — home">
            <span className="font-serif text-2xl tracking-[0.35em] text-white">ZEVAR</span>
            <span className="mt-1 text-[9px] tracking-[0.5em] text-gold-500">BY ZAHID</span>
          </Link>
          <p className="mt-5 text-sm leading-relaxed text-white/70">{footer.about}</p>
          <div className="mt-6 flex gap-3">
            {general.facebook && (
              <SocialLink href={general.facebook} label="Facebook">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </SocialLink>
            )}
            {general.instagram && (
              <SocialLink href={general.instagram} label="Instagram">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </SocialLink>
            )}
            {general.tiktok && (
              <SocialLink href={general.tiktok} label="TikTok">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <path d="M9 12a4 4 0 1 0 4 4V4c.6 2.5 2.4 4.4 5 5" />
                </svg>
              </SocialLink>
            )}
            {general.whatsapp && (
              <SocialLink
                href={`https://wa.me/${general.whatsapp.replace(/[^\d]/g, "")}`}
                label="WhatsApp"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
              </SocialLink>
            )}
          </div>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="min-w-[160px] flex-1 basis-40">
            <h3 className="text-xs font-medium uppercase tracking-[0.22em] text-gold-300">
              {column.title}
            </h3>
            <ul className="mt-5 space-y-2.5">
              {column.links.map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <Link
                    href={link.url}
                    className="text-sm text-white/70 transition-colors hover:text-gold-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* payment strip */}
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap items-center gap-3 py-7">
          <span className="mr-2 text-[10px] uppercase tracking-[0.22em] text-white/50">
            We accept
          </span>
          {paymentChips.map((chip) => (
            <span
              key={chip.label}
              className="border px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80"
              style={{ borderColor: chip.borderColor }}
            >
              {chip.label}
            </span>
          ))}
        </div>
      </div>

      {/* bottom bar */}
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/50 sm:flex-row">
          <p>{footer.copyright}</p>
          <div className="flex items-center gap-5">
            <Link href="/pages/privacy-policy" className="transition-colors hover:text-gold-300">
              Privacy Policy
            </Link>
            <Link href="/pages/terms-of-service" className="transition-colors hover:text-gold-300">
              Terms of Service
            </Link>
            <span className="hidden sm:inline">Powered by Zevar</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
