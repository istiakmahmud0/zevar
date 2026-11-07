"use server";

import { z } from "zod";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

export interface NewsletterState {
  ok: boolean;
  /** machine-readable error key, absent when ok */
  error?: "invalid" | "duplicate" | "unknown";
  /** changes on every submission so client effects re-run */
  nonce: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => EMAIL_RE.test(value), { message: "invalid" });

export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData
): Promise<NewsletterState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) {
    return { ok: false, error: "invalid", nonce: Date.now() };
  }
  try {
    const inserted = await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data, source: "footer" })
      .onConflictDoNothing({ target: newsletterSubscribers.email })
      .returning({ id: newsletterSubscribers.id });
    if (inserted.length === 0) {
      return { ok: false, error: "duplicate", nonce: Date.now() };
    }
    return { ok: true, nonce: Date.now() };
  } catch {
    return { ok: false, error: "unknown", nonce: Date.now() };
  }
}

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export interface ContactState {
  ok: boolean;
  /** field-level error messages */
  errors?: { name?: string; phone?: string; message?: string };
  nonce: number;
}

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .refine((value) => /^01[3-9]\d{8}$/.test(value), { message: "phone" }),
  message: z.string().trim().min(10).max(2000),
});

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData
): Promise<ContactState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    const errors: NonNullable<ContactState["errors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "name" && !errors.name) {
        errors.name = "Please enter your name (at least 2 characters).";
      } else if (key === "phone" && !errors.phone) {
        errors.phone = "Enter a valid Bangladeshi mobile number, e.g. 01712345678.";
      } else if (key === "message" && !errors.message) {
        errors.message = "Please write a message of at least 10 characters.";
      }
    }
    return { ok: false, errors, nonce: Date.now() };
  }

  const { phone } = parsed.data;
  try {
    // Stored as a contact lead: email column is keyed by phone so repeat
    // submissions of the same number don't duplicate rows.
    await db
      .insert(newsletterSubscribers)
      .values({ email: `${phone}@contact.local`, source: "contact" })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
    return { ok: true, nonce: Date.now() };
  } catch {
    return {
      ok: false,
      errors: { message: "Something went wrong. Please try again in a moment." },
      nonce: Date.now(),
    };
  }
}

/* ------------------------------------------------------------------ */
/* WP4: append checkout/account actions below this line.               */
/* ------------------------------------------------------------------ */
