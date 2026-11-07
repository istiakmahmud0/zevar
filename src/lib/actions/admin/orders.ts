"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orders } from "@/db/schema";
import { assertAdminSession } from "./session";
import { revalidateStore, zodMessage } from "./shared";
import { ORDER_STATUSES, PAYMENT_STATUSES, type ActionState } from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

const statusUpdateSchema = z.object({
  orderId: z.number().int().positive(),
  status: z.enum(ORDER_STATUSES, { error: "Choose a valid order status." }),
  note: z.string().trim().max(500, "Note is too long (max 500 characters)."),
});

/** Update order status and append a timeline event. */
export async function updateOrderStatus(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = statusUpdateSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const { orderId, status, note } = parsed.data;

  const [order] = await db
    .select({ id: orders.id, status: orders.status })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return { error: "Order not found." };

  await db
    .update(orders)
    .set({ status, updatedAt: new Date() })
    .where(eq(orders.id, orderId));

  await db.insert(orderEvents).values({
    orderId,
    status,
    note: note || null,
  });

  revalidateStore();
  return { success: `Order marked as ${status}.` };
}

const paymentUpdateSchema = z.object({
  orderId: z.number().int().positive(),
  paymentStatus: z.enum(PAYMENT_STATUSES, { error: "Choose a valid payment status." }),
});

/** Update payment status (also used by "Verify & mark paid"). */
export async function updatePaymentStatus(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = paymentUpdateSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const { orderId, paymentStatus } = parsed.data;

  const updated = await db
    .update(orders)
    .set({ paymentStatus, updatedAt: new Date() })
    .where(eq(orders.id, orderId))
    .returning({ id: orders.id });
  if (!updated.length) return { error: "Order not found." };

  revalidateStore();
  return { success: `Payment marked as ${paymentStatus}.` };
}
