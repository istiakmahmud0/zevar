"use server";

import { asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  orderEvents,
  orderItems,
  orders,
  productVariants,
  products,
  type Order,
} from "@/db/schema";
import { getCustomerSession } from "@/lib/auth";
import { getSettings, computeShippingFee } from "@/lib/settings";
import { resolvePaymentMethods, validateManualPayment } from "@/lib/payments";
import { generateOrderNumber } from "@/lib/utils";
import { cartLineSchema, checkoutSchema } from "@/lib/validators";

/* ------------------------------ placeOrder ------------------------------ */

export interface PlaceOrderState {
  ok: boolean;
  orderNumber?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/**
 * Places an order from the client cart. Cart lines arrive as a JSON string in
 * the `items` field — prices, stock and availability are re-verified against
 * the database and totals are computed server-side. Never trust client prices.
 */
export async function placeOrder(
  _prev: PlaceOrderState | null,
  formData: FormData
): Promise<PlaceOrderState> {
  try {
    // 1) Validate form fields
    const payload: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      if (key !== "items" && typeof value === "string") payload[key] = value;
    }
    const parsed = checkoutSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: "Please correct the highlighted fields and try again.",
        fieldErrors: fieldErrorsOf(parsed.error),
      };
    }
    const data = parsed.data;

    // 2) Validate cart lines (merged defensively against duplicates)
    let rawItems: unknown = [];
    try {
      rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
    } catch {
      rawItems = [];
    }
    const itemsParsed = z.array(cartLineSchema).min(1).safeParse(rawItems);
    if (!itemsParsed.success) {
      return {
        ok: false,
        error: "Your cart appears to be empty. Add a piece before placing your order.",
      };
    }
    const merged = new Map<string, z.infer<typeof cartLineSchema>>();
    for (const line of itemsParsed.data) {
      const key = `${line.productId}:${line.variantId ?? "base"}`;
      const existing = merged.get(key);
      merged.set(
        key,
        existing ? { ...existing, qty: Math.min(existing.qty + line.qty, 99) } : line
      );
    }
    const lines = [...merged.values()];

    // 3) Payment method must be enabled in settings
    const settings = await getSettings();
    const enabled = resolvePaymentMethods(settings.payment).map((o) => o.id);
    if (!enabled.includes(data.paymentMethod)) {
      return {
        ok: false,
        error: "This payment method is currently unavailable. Please choose another.",
      };
    }

    // 4) Re-price every line from the database
    const productIds = [...new Set(lines.map((l) => l.productId))];
    const variantIds = lines
      .map((l) => l.variantId)
      .filter((v): v is number => v != null);
    const [productRows, variantRows] = await Promise.all([
      db.select().from(products).where(inArray(products.id, productIds)),
      variantIds.length
        ? db.select().from(productVariants).where(inArray(productVariants.id, variantIds))
        : Promise.resolve([] as (typeof productVariants.$inferSelect)[]),
    ]);
    const productById = new Map(productRows.map((p) => [p.id, p]));
    const variantById = new Map(variantRows.map((v) => [v.id, v]));

    const priced: {
      line: z.infer<typeof cartLineSchema>;
      product: (typeof products.$inferSelect);
      variant: (typeof productVariants.$inferSelect) | null;
      unitPrice: number;
      lineTotal: number;
    }[] = [];

    for (const line of lines) {
      const product = productById.get(line.productId);
      if (!product || !product.isActive) {
        return {
          ok: false,
          error: "Some pieces in your cart are no longer available. Please review your cart.",
        };
      }
      const variant = line.variantId != null ? variantById.get(line.variantId) : undefined;
      if (line.variantId != null && (!variant || variant.productId !== product.id)) {
        return {
          ok: false,
          error: `The selected option for ${product.name} is no longer available.`,
        };
      }
      const unitPrice = variant?.price ?? product.price;
      const stock = variant ? variant.stock : product.stock;
      if (stock < line.qty) {
        return {
          ok: false,
          error:
            stock <= 0
              ? `Sorry, ${product.name} has just sold out. Please remove it from your cart.`
              : `Only ${stock} left of ${product.name}${
                  variant ? ` (${variant.name})` : ""
                }. Please update the quantity in your cart.`,
        };
      }
      priced.push({ line, product, variant: variant ?? null, unitPrice, lineTotal: unitPrice * line.qty });
    }

    const subtotal = priced.reduce((sum, p) => sum + p.lineTotal, 0);
    const shippingFee = computeShippingFee(settings.shipping, data.division, subtotal);
    const total = subtotal + shippingFee;

    // 5) Payment details per configured mode:
    //    - manual: TrxID (+ optional sender number) from the customer.
    //    - gateway (v1): verified-later without TrxID — payment is completed
    //      via customer contact; the gateway stub is never invoked.
    let paymentDetails: Record<string, string> | null = null;
    if (data.paymentMethod !== "cod") {
      const mode = settings.payment[data.paymentMethod].mode;
      if (mode === "manual") {
        if (!data.trxId || data.trxId.trim().length < 6) {
          return {
            ok: false,
            error: "TrxID is required for bKash/Nagad payment",
            fieldErrors: { trxId: "TrxID is required for bKash/Nagad payment" },
          };
        }
        const manual = validateManualPayment(data.paymentMethod, {
          trxId: data.trxId,
          senderNumber: data.senderNumber,
        });
        if (!manual.ok) {
          return { ok: false, error: manual.error ?? "Please check your payment details." };
        }
        paymentDetails = {
          trxId: (data.trxId ?? "").trim().toUpperCase(),
          ...(data.senderNumber ? { senderNumber: data.senderNumber.trim() } : {}),
        };
      } else {
        paymentDetails = {
          note: "gateway-mode order, payment to be completed via customer contact",
        };
      }
    }

    // 6) Persist order + items + first event + stock updates atomically
    const session = await getCustomerSession();

    async function insertOrder(orderNumber: string) {
      await db.transaction(async (tx) => {
        const [order] = await tx
          .insert(orders)
          .values({
            orderNumber,
            customerId: session?.id ?? null,
            customerName: data.customerName,
            email: data.email ? data.email : null,
            phone: data.phone,
            division: data.division,
            district: data.district,
            addressLine: data.addressLine,
            postcode: data.postcode ? data.postcode : null,
            notes: data.notes ? data.notes : null,
            subtotal,
            shippingFee,
            total,
            paymentMethod: data.paymentMethod,
            paymentStatus: "pending",
            paymentDetails,
            status: "pending",
          })
          .returning({ id: orders.id });

        await tx.insert(orderItems).values(
          priced.map((p) => ({
            orderId: order.id,
            productId: p.product.id,
            variantId: p.variant?.id ?? null,
            name: p.product.name,
            variantName: p.variant?.name ?? null,
            sku: p.variant?.sku ?? p.product.sku,
            image: p.variant?.image ?? p.product.images[0] ?? null,
            unitPrice: p.unitPrice,
            qty: p.line.qty,
            lineTotal: p.lineTotal,
          }))
        );

        await tx.insert(orderEvents).values({
          orderId: order.id,
          status: "pending",
          note: "Order placed",
        });

        for (const p of priced) {
          await tx
            .update(products)
            .set({
              stock: sql`GREATEST(${products.stock} - ${p.line.qty}, 0)`,
              salesCount: sql`${products.salesCount} + ${p.line.qty}`,
            })
            .where(eq(products.id, p.product.id));
          if (p.variant) {
            await tx
              .update(productVariants)
              .set({ stock: sql`GREATEST(${productVariants.stock} - ${p.line.qty}, 0)` })
              .where(eq(productVariants.id, p.variant.id));
          }
        }
      });
    }

    let orderNumber = generateOrderNumber();
    try {
      await insertOrder(orderNumber);
    } catch (error) {
      // Rare order-number collision (unique index) — regenerate once and retry.
      if ((error as { code?: string }).code === "23505") {
        orderNumber = generateOrderNumber();
        await insertOrder(orderNumber);
      } else {
        throw error;
      }
    }

    return { ok: true, orderNumber };
  } catch (error) {
    console.error("[placeOrder] failed:", error);
    return {
      ok: false,
      error: "Something went wrong placing your order. Please try again.",
    };
  }
}

/* ------------------------------ trackOrder ------------------------------ */

export interface TrackedOrderEvent {
  status: Order["status"];
  note: string | null;
  createdAt: string;
}

export interface TrackedOrder {
  orderNumber: string;
  status: Order["status"];
  total: number;
  paymentMethod: Order["paymentMethod"];
  createdAt: string;
  events: TrackedOrderEvent[];
}

export interface TrackOrderState {
  ok: boolean;
  error?: string;
  order?: TrackedOrder;
}

/**
 * Public order lookup: requires both the order number and the phone number
 * used at checkout, and returns only sanitized fields (no address/email).
 */
export async function trackOrder(
  _prev: TrackOrderState | null,
  formData: FormData
): Promise<TrackOrderState> {
  try {
    const orderNumber = String(formData.get("orderNumber") ?? "").trim().toUpperCase();
    const phone = String(formData.get("phone") ?? "").trim();

    if (!orderNumber || !phone) {
      return { ok: false, error: "Enter your order number and the phone number used at checkout." };
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    // Phones are stored as entered at checkout (some seeded/demo orders use
    // "01XXX-XXXXXX"), so compare digit-normalized values rather than raw strings.
    const digits = (p: string) => p.replace(/\D+/g, "");
    if (!order || digits(order.phone) !== digits(phone)) {
      return { ok: false, error: "No order found with this number and phone." };
    }

    const events = await db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id));

    return {
      ok: true,
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt.toISOString(),
        events: events.map((e) => ({
          status: e.status,
          note: e.note,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  } catch (error) {
    console.error("[trackOrder] failed:", error);
    return { ok: false, error: "Could not look up your order right now. Please try again." };
  }
}
