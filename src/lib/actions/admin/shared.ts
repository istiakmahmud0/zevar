/**
 * Server-side helpers shared by admin action files.
 * NOT a "use server" module — plain imports only, never imported by client code.
 */
import { revalidatePath } from "next/cache";

/** Revalidate the whole site (storefront + admin views) after a mutation. */
export function revalidateStore(): void {
  revalidatePath("/", "layout");
}

/** Revalidate only admin surfaces (used by order-only mutations). */
export function revalidateAdmin(): void {
  revalidatePath("/admin", "layout");
}

/** Map a Postgres error to a friendly admin-facing message, if possible. */
export function pgFriendlyError(e: unknown, context: string): string | null {
  const err = e as { code?: string; constraint?: string; message?: string };
  if (err?.code === "23505") {
    // unique constraint e.g. products_slug_key
    const field = err.constraint?.split("_").slice(1, -1).join(" ") || "field";
    return `That ${field} is already in use. Please choose another.`;
  }
  if (err?.code === "23503") {
    return `This ${context} is referenced by other records and cannot be changed this way.`;
  }
  return null;
}

/** First friendly message from a zod safeParse error. */
export function zodMessage(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Please check the highlighted fields.";
}
