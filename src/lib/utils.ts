import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format whole-BDT amounts like "৳12,500" */
export function formatBDT(amount: number): string {
  return `৳${new Intl.NumberFormat("en-IN").format(Math.round(amount))}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function discountPercent(price: number, comparePrice?: number | null): number | null {
  if (!comparePrice || comparePrice <= price) return null;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Unambiguous uppercase alphabet (no 0/O/1/I/L) for order-number suffixes. */
const ORDER_SUFFIX_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomSuffix(length: number): string {
  let out = "";
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const values = new Uint32Array(length);
    globalThis.crypto.getRandomValues(values);
    for (let i = 0; i < length; i++) {
      out += ORDER_SUFFIX_ALPHABET[values[i] % ORDER_SUFFIX_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      out += ORDER_SUFFIX_ALPHABET[Math.floor(Math.random() * ORDER_SUFFIX_ALPHABET.length)];
    }
  }
  return out;
}

/**
 * Order number like ZV20261107A7K9QX — 16 chars (fits varchar(30)), with a
 * 6-char unambiguous suffix (~887M combinations/day) so public confirmation
 * pages are not guessable.
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `ZV${y}${m}${d}${randomSuffix(6)}`;
}
