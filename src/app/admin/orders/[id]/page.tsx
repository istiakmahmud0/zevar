import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, User } from "lucide-react";
import { db } from "@/db";
import { orderEvents, orderItems, orders } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/lib/actions/admin/types";
import { formatBDT, formatDate, formatDateTime } from "@/lib/utils";
import {
  AdminPageHeader,
  AdminTable,
  Card,
  StatusBadge,
  Td,
  Thumb,
} from "@/components/admin/ui";
import { OrderStatusControl, PaymentStatusControl, PrintButton } from "@/components/admin/order-controls";

export const metadata: Metadata = { title: "Order detail" };

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) notFound();

  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, orderId)).orderBy(desc(orderEvents.createdAt), desc(orderEvents.id)),
  ]);

  const manual = order.paymentMethod === "bkash" || order.paymentMethod === "nagad";
  const paymentDetails =
    order.paymentDetails && Object.keys(order.paymentDetails).length > 0 ? order.paymentDetails : null;

  return (
    <div>
      <AdminPageHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDateTime(order.createdAt)} · ${items.length} item${items.length === 1 ? "" : "s"}`}
        actions={
          <div className="flex items-center gap-3">
            <PrintButton />
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All orders
            </Link>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge tone={order.status as OrderStatus} />
        <StatusBadge tone={order.paymentStatus as PaymentStatus} />
        <span className="text-xs uppercase tracking-wider text-muted">
          via {(order.paymentMethod as PaymentMethod) === "cod" ? "Cash on delivery" : order.paymentMethod}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card title="Items" bodyClassName="p-0">
            <AdminTable head={["", "Item", "Variant", "SKU", "Unit", "Qty", "Line"]} className="border-0">
              {items.map((it) => (
                <tr key={it.id}>
                  <Td>
                    <Thumb src={it.image} alt="" className="h-14 w-11" />
                  </Td>
                  <Td>
                    {it.productId ? (
                      <Link
                        href={`/admin/products/${it.productId}`}
                        className="font-medium text-ink hover:text-emerald-900 hover:underline"
                      >
                        {it.name}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink">{it.name}</span>
                    )}
                  </Td>
                  <Td className="text-muted">{it.variantName ?? "—"}</Td>
                  <Td className="text-xs text-muted">{it.sku ?? "—"}</Td>
                  <Td className="text-ink">{formatBDT(it.unitPrice)}</Td>
                  <Td className="text-ink">{it.qty}</Td>
                  <Td className="font-medium text-ink">{formatBDT(it.lineTotal)}</Td>
                </tr>
              ))}
            </AdminTable>
          </Card>

          <Card title="Timeline" bodyClassName="p-5">
            {events.length === 0 ? (
              <p className="text-sm text-muted">No events recorded yet.</p>
            ) : (
              <ol className="relative space-y-5 border-l border-line pl-5">
                {events.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-[1.55rem] top-1.5 h-2.5 w-2.5 border border-line bg-white"
                      style={{ backgroundColor: ev.status === order.status ? "#c6a15b" : "#fff" }}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={ev.status as OrderStatus} />
                      <span className="text-xs text-muted">{formatDateTime(ev.createdAt)}</span>
                    </div>
                    {ev.note ? <p className="mt-1 text-sm text-ink">{ev.note}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <Card title="Fulfilment">
            <OrderStatusControl orderId={order.id} current={order.status as OrderStatus} />
          </Card>

          <Card title="Payment">
            <PaymentStatusControl
              orderId={order.id}
              current={order.paymentStatus as PaymentStatus}
              method={order.paymentMethod}
              manual={manual}
            />
            {manual && paymentDetails ? (
              <div className="mt-4 border border-gold-300 bg-gold-500/10 p-3 text-sm">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a5f22]">
                  Customer-submitted details
                </p>
                {Object.entries(paymentDetails).map(([k, v]) => (
                  <p key={k} className="text-ink">
                    <span className="text-muted">{k}: </span>
                    {v}
                  </p>
                ))}
                <p className="mt-2 text-xs text-muted">
                  Match the TrxID in your {order.paymentMethod} merchant panel before marking paid.
                </p>
              </div>
            ) : null}
          </Card>

          <Card title="Customer">
            <div className="space-y-1 text-sm">
              <p className="font-medium text-ink">{order.customerName}</p>
              {order.email ? <p className="text-muted">{order.email}</p> : null}
              <p className="text-muted">{order.phone}</p>
            </div>
            {order.customerId ? (
              <Link
                href={`/admin/customers/${order.customerId}`}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline"
              >
                <User className="h-3.5 w-3.5" aria-hidden />
                View customer profile
              </Link>
            ) : (
              <p className="mt-3 text-xs text-muted">Guest checkout — no customer account.</p>
            )}
          </Card>

          <Card title="Shipping address">
            <address className="space-y-1 text-sm not-italic text-ink">
              <p className="font-medium">{order.customerName}</p>
              <p>{order.addressLine}</p>
              <p>
                {order.district}, {order.division}
                {order.postcode ? ` ${order.postcode}` : ""}
              </p>
              <p className="text-muted">{order.phone}</p>
            </address>
          </Card>

          <Card title="Totals">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-ink">{formatBDT(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="text-ink">{order.shippingFee === 0 ? "Free" : formatBDT(order.shippingFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt className="text-ink">Total</dt>
                <dd className="text-emerald-900">{formatBDT(order.total)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-muted">Ordered on {formatDate(order.createdAt)}</p>
          </Card>

          {order.notes ? (
            <Card title="Customer notes">
              <p className="whitespace-pre-line text-sm text-ink">{order.notes}</p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
