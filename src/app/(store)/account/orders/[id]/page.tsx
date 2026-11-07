import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { orderEvents, orderItems, orders } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth";
import {
  OrderStatusBadge,
  OrderTracker,
  paymentMethodLabel,
} from "@/components/cart/order-tracker";
import { formatBDT, formatDateTime } from "@/lib/utils";

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Order Details",
  robots: { index: false, follow: false },
};

export default async function AccountOrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const customer = await getCustomerSession();
  if (!customer) redirect("/account/login");

  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  // Ownership check — a customer can only view their own orders.
  if (!order || order.customerId !== customer.id) notFound();

  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
  ]);

  const trxId = order.paymentDetails?.trxId;

  return (
    <div>
      <Link
        href="/account"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to account
      </Link>

      <header className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-medium tracking-[0.04em] text-ink">
            {order.orderNumber}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Placed <time dateTime={order.createdAt.toISOString()}>{formatDateTime(order.createdAt)}</time>
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      <section
        aria-labelledby="order-progress-heading"
        className="mt-8 border border-line p-6 sm:p-8"
      >
        <h3 id="order-progress-heading" className="sr-only">
          Order progress
        </h3>
        <OrderTracker status={order.status} events={events} />
      </section>

      <section aria-labelledby="order-items-heading" className="mt-8 border border-line">
        <h3
          id="order-items-heading"
          className="border-b border-line bg-cream/60 px-6 py-4 font-serif text-xl font-medium text-ink"
        >
          Items
        </h3>
        <ul className="divide-y divide-line px-6">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-4 py-5">
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-cream">
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                ) : null}
              </div>
              <div className="flex flex-1 items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium leading-snug text-ink">{item.name}</p>
                  {item.variantName && (
                    <p className="mt-0.5 text-xs text-muted">{item.variantName}</p>
                  )}
                  {item.sku && (
                    <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-muted">
                      SKU: {item.sku}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted">
                    {item.qty} × {formatBDT(item.unitPrice)}
                  </p>
                </div>
                <p className="text-sm font-medium text-ink">{formatBDT(item.lineTotal)}</p>
              </div>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line px-6 py-5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium text-ink">{formatBDT(order.subtotal)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="font-medium text-ink">
              {order.shippingFee === 0 ? "Free" : formatBDT(order.shippingFee)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-3">
            <dt className="text-sm font-medium uppercase tracking-[0.14em] text-ink">Total</dt>
            <dd className="text-xl font-medium text-ink">{formatBDT(order.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section aria-labelledby="order-payment-heading" className="border border-line p-6">
          <h3 id="order-payment-heading" className="text-xs uppercase tracking-[0.2em] text-muted">
            Payment
          </h3>
          <p className="mt-2 text-sm font-medium text-ink">
            {paymentMethodLabel(order.paymentMethod)}
          </p>
          <p className="mt-2 text-xs text-muted">
            Status: {order.paymentStatus === "paid" ? "Paid" : order.paymentStatus === "pending" ? "Pending" : order.paymentStatus}
          </p>
          {order.paymentMethod === "cod" ? (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Pay {formatBDT(order.total)} in cash when your order arrives.
            </p>
          ) : (
            order.paymentStatus === "pending" && (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                We will verify your payment and confirm shortly.
              </p>
            )
          )}
          {trxId && (
            <p className="mt-1 text-xs text-muted">
              TrxID: <span className="tracking-[0.08em]">{trxId}</span>
            </p>
          )}
        </section>

        <section aria-labelledby="order-address-heading" className="border border-line p-6">
          <h3 id="order-address-heading" className="text-xs uppercase tracking-[0.2em] text-muted">
            Delivery Address
          </h3>
          <address className="mt-2 text-sm not-italic leading-relaxed text-ink">
            {order.customerName}
            <br />
            {order.addressLine}
            <br />
            {order.district}, {order.division}
            {order.postcode ? ` ${order.postcode}` : ""}
            <br />
            {order.phone}
          </address>
        </section>
      </div>
    </div>
  );
}
