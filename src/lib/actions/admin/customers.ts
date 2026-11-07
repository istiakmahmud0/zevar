"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, newsletterSubscribers } from "@/db/schema";
import { assertAdminSession } from "./session";
import { revalidateAdmin, revalidateStore, zodMessage } from "./shared";
import type { ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

/** Block or unblock a customer (blocked customers cannot sign in). */
export async function toggleCustomerBlocked(id: number, blocked: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const schema = z.object({ id: z.number().int().positive(), blocked: z.boolean() });
  const parsed = schema.safeParse({ id, blocked });
  if (!parsed.success) return { error: zodMessage(parsed.error) };

  const updated = await db
    .update(customers)
    .set({ isBlocked: blocked })
    .where(eq(customers.id, id))
    .returning({ id: customers.id });
  if (!updated.length) return { error: "Customer not found." };

  revalidateAdmin();
  return { success: blocked ? "Customer blocked." : "Customer unblocked." };
}

/** Remove a newsletter subscriber. */
export async function deleteSubscriber(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, id));
  revalidateStore();
  return { success: "Subscriber removed." };
}
