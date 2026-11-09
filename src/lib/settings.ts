import "server-only";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { cache } from "react";

/* ------------------------- Settings shapes ------------------------- */

export interface AnnouncementSettings {
  messages: string[];
  speedSeconds: number;
}

export interface GeneralSettings {
  storeName: string;
  tagline: string;
  logoText: string;
  logoImage: string | null;
  phone: string;
  email: string;
  address: string;
  /** Google Maps link for the showroom — used by the map tile and contact page. */
  mapUrl: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  whatsapp: string;
}

export interface TrustBadge {
  icon: string; // lucide icon name key: truck, shield, headset, lock
  title: string;
  subtitle: string;
}

export interface ShippingSettings {
  insideDhaka: number;
  outsideDhaka: number;
  freeShippingOver: number | null; // whole BDT, null = disabled
  deliveryNoteInside: string;
  deliveryNoteOutside: string;
}

export interface PaymentSettings {
  cod: { enabled: boolean; note: string };
  bkash: { enabled: boolean; mode: "manual" | "gateway"; number: string; note: string };
  nagad: { enabled: boolean; mode: "manual" | "gateway"; number: string; note: string };
}

export interface FooterLink {
  label: string;
  url: string;
}

export interface FooterSettings {
  about: string;
  columns: { title: string; links: FooterLink[] }[];
  copyright: string;
  /** When false, the footer "Join the Zevar Circle" signup band is hidden. */
  showNewsletter: boolean;
}

/* ------------------------- Defaults ------------------------- */

const DEFAULTS = {
  announcement: {
    messages: ["Free delivery on orders over ৳4,999", "Cash on Delivery available all over Bangladesh"],
    speedSeconds: 5,
  } satisfies AnnouncementSettings,
  general: {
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
  } satisfies GeneralSettings,
  trust_badges: {
    badges: [
      { icon: "truck", title: "Fast Delivery", subtitle: "All over Bangladesh" },
      { icon: "shield", title: "Genuine Products", subtitle: "Quality guaranteed" },
      { icon: "headset", title: "Customer Care", subtitle: "Sat–Thu, 10am–8pm" },
      { icon: "lock", title: "Secure Payment", subtitle: "bKash · Nagad · COD" },
    ],
  },
  shipping: {
    insideDhaka: 70,
    outsideDhaka: 130,
    freeShippingOver: 4999,
    deliveryNoteInside: "Delivered within 1–2 working days",
    deliveryNoteOutside: "Delivered within 2–4 working days",
  } satisfies ShippingSettings,
  payment: {
    cod: { enabled: true, note: "Pay cash when you receive the order" },
    bkash: { enabled: true, mode: "manual", number: "01345-731357", note: "Send money to the bKash merchant number, then enter the TrxID" },
    nagad: { enabled: true, mode: "manual", number: "01345-731357", note: "Send money to the Nagad merchant number, then enter the TrxID" },
  } satisfies PaymentSettings,
  footer: {
    about:
      "Zevar by Zahid curates premium bags, watches and girls' ornaments and men's accessories for the modern Bangladeshi wardrobe — genuine quality, elegant design, honest prices.",
    columns: [],
    copyright: "© 2026 Zevar by Zahid. All rights reserved.",
    showNewsletter: false,
  } satisfies FooterSettings,
} as const;

type SettingsKey = keyof typeof DEFAULTS;

/** Reads all settings at once (cached per request). */
export const getSettings = cache(async () => {
  const keys = Object.keys(DEFAULTS) as SettingsKey[];
  let rows: { key: string; value: Record<string, unknown> }[] = [];
  try {
    rows = await db
      .select({ key: siteSettings.key, value: siteSettings.value })
      .from(siteSettings)
      .where(inArray(siteSettings.key, keys));
  } catch {
    // DB not migrated yet — fall back to defaults
  }
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const merged = {} as Record<SettingsKey, unknown>;
  for (const key of keys) {
    const def = DEFAULTS[key] as Record<string, unknown>;
    const dbVal = map.get(key);
    merged[key] =
      dbVal && typeof dbVal === "object" && !Array.isArray(dbVal)
        ? { ...def, ...dbVal }
        : dbVal ?? def;
  }
  return {
    announcement: merged.announcement as AnnouncementSettings,
    general: merged.general as GeneralSettings,
    trustBadges: (merged.trust_badges as { badges: TrustBadge[] }).badges,
    shipping: merged.shipping as ShippingSettings,
    payment: merged.payment as PaymentSettings,
    footer: merged.footer as FooterSettings,
  };
});

export type SiteSettings = Awaited<ReturnType<typeof getSettings>>;

/** Compute the shipping fee for a checkout. */
export function computeShippingFee(
  shipping: ShippingSettings,
  division: string,
  subtotal: number
): number {
  if (shipping.freeShippingOver != null && subtotal >= shipping.freeShippingOver) return 0;
  return division === "Dhaka" ? shipping.insideDhaka : shipping.outsideDhaka;
}
