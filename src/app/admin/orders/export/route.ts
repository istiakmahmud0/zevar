import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/**
 * CSV export of orders (admin only). Optional ?status=<status> filters the
 * export to one fulfilment status, matching the admin orders page tabs.
 */
export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    return new Response("Unauthorized", { status: 401 });
  }

  const status = new URL(request.url).searchParams.get("status");
  const base = db.select().from(orders).$dynamic();
  const rows = await (status ? base.where(eq(orders.status, status as typeof orders.$inferSelect.status)) : base)
    .orderBy(desc(orders.createdAt));

  // items summary per order
  const itemRows = rows.length
    ? await db
        .select({
          orderId: orderItems.orderId,
          name: orderItems.name,
          variant: orderItems.variantName,
          qty: orderItems.qty,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, rows.map((r) => r.id)))
    : [];
  const itemsByOrder = new Map<number, string>();
  for (const it of itemRows) {
    const label = `${it.name}${it.variant ? ` (${it.variant})` : ""} ×${it.qty}`;
    itemsByOrder.set(it.orderId, [itemsByOrder.get(it.orderId), label].filter(Boolean).join("; "));
  }

  const header =
    "orderNumber,date,status,paymentMethod,paymentStatus,trxId,customerName,phone,email,division,district,address,postcode,items,subtotal,shippingFee,total,notes";
  const body = rows
    .map((o) =>
      [
        o.orderNumber,
        o.createdAt.toISOString().slice(0, 16).replace("T", " "),
        o.status,
        o.paymentMethod,
        o.paymentStatus,
        o.paymentDetails?.trxId ?? "",
        o.customerName,
        o.phone,
        o.email ?? "",
        o.division,
        o.district,
        o.addressLine,
        o.postcode ?? "",
        itemsByOrder.get(o.id) ?? "",
        String(o.subtotal),
        String(o.shippingFee),
        String(o.total),
        o.notes ?? "",
      ]
        .map(csvEscape)
        .join(",")
    )
    .join("\n");

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = status ? `-${status}` : "";
  return new Response(`${header}\n${body}\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zevar-orders${suffix}-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
