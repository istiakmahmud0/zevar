"use server";

import { z } from "zod";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { assertAdminSession } from "./session";
import { revalidateStore, zodMessage } from "./shared";
import type { ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

const money = z
  .number({ error: "Enter a whole number of taka." })
  .int("Amounts must be whole taka.")
  .min(0, "Amounts cannot be negative.");

const generalSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required.").max(120),
  tagline: z.string().trim().max(160),
  logoText: z.string().trim().max(30),
  logoImage: z.string().trim().nullable(),
  phone: z.string().trim().max(30),
  email: z.string().trim().email("Enter a valid email address.").max(255).or(z.literal("")),
  address: z.string().trim().max(300),
  mapUrl: z.string().trim().max(500),
  facebook: z.string().trim().max(255),
  instagram: z.string().trim().max(255),
  tiktok: z.string().trim().max(255),
  whatsapp: z.string().trim().max(60),
});

const shippingSchema = z.object({
  insideDhaka: money,
  outsideDhaka: money,
  freeShippingOver: money.nullable(),
  deliveryNoteInside: z.string().trim().max(200),
  deliveryNoteOutside: z.string().trim().max(200),
});

const channelSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(["manual", "gateway"]),
  number: z.string().trim().max(30),
  note: z.string().trim().max(300),
});

const paymentSchema = z.object({
  cod: z.object({ enabled: z.boolean(), note: z.string().trim().max(300) }),
  bkash: channelSchema,
  nagad: channelSchema,
});

const trustBadgeSchema = z.object({
  icon: z.enum(["truck", "shield", "headset", "lock"]),
  title: z.string().trim().min(1, "Badge title is required.").max(60),
  subtitle: z.string().trim().max(120),
});

const trustBadgesSchema = z.object({
  badges: z.array(trustBadgeSchema).length(4, "Provide exactly 4 trust badges."),
});

const footerSchema = z.object({
  about: z.string().trim().max(1000),
  columns: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Column title is required.").max(60),
        links: z
          .array(
            z.object({
              label: z.string().trim().min(1, "Link label is required.").max(80),
              url: z.string().trim().min(1, "Link URL is required.").max(255),
            })
          )
          .max(12),
      })
    )
    .max(4),
  copyright: z.string().trim().max(200),
  showNewsletter: z.boolean(),
});

const SCHEMAS = {
  general: generalSchema,
  shipping: shippingSchema,
  payment: paymentSchema,
  trust_badges: trustBadgesSchema,
  footer: footerSchema,
} as const;

export type SettingsGroupKey = keyof typeof SCHEMAS;

/**
 * Upsert one settings group (site_settings row). Payloads are validated with
 * the matching zod schema above.
 */
export async function saveSettingsGroup(key: SettingsGroupKey, payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const schema = SCHEMAS[key] as z.ZodType<unknown>;
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error as { issues: { message: string }[] }) };

  try {
    await db
      .insert(siteSettings)
      .values({ key, value: parsed.data as Record<string, unknown> })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: parsed.data as Record<string, unknown>, updatedAt: new Date() },
      });
  } catch {
    return { error: "Could not save these settings. Please try again." };
  }

  revalidateStore();
  return { success: "Settings saved." };
}
