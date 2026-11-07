import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { OrderStatusBadge, paymentMethodLabel } from "@/components/cart/order-tracker";
import { formatBDT, formatDateTime } from "@/lib/utils";

interface OrderPageProps {
  params: Promise<{ orderNumber: string }>;
}

/** Public pages show a masked phone, e.g. 01•••••• 567 — full number stays in the customer's account. */
function maskPhone(phone: string): string {
  const digits = phone.trim();
  if (digits.length < 6) return "•".repeat(digits.length);
  return `${digits.slice(0, 2)}${"•".repeat(digits.length - 5)} ${digits.slice(-3)}`;
}

export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Order ${decodeURIComponent(orderNumber)}`,
    description: "Your Zevar by Zahid order confirmation.",
    robots: { index: false, follow: false },
  };
}

export default async function OrderConfirmationPage({ params }: OrderPageProps) {
  const { orderNumber } = await params;
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, decodeURIComponent(orderNumber).toUpperCase()))
    .limit(1);
  if (!order) notFound();

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.id));

  const firstName = order.customerName.trim().split(/\s+/)[0] ?? "";
  const isManualPayment = order.paymentMethod !== "cod";
  const paymentPending = isManualPayment && order.paymentStatus === "pending";
  const isGatewayMode = Boolean(order.paymentDetails?.note);
  const trxId = order.paymentDetails?.trxId;

  return (
    <div className="container-x section-y">
      <div className="mx-auto max-w-3xl">
        {/* Hero */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-900 text-white">
            <Check className="h-8 w-8" strokeWidth={2} aria-hidden />
          </div>
          <p className="mt-6 text-xs uppercase tracking-[0.25em] text-gold-500">Order received</p>
          <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
            Thank you{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            Your order has been placed. We will contact you at {maskPhone(order.phone)} to
            confirm.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-muted">
            <span className="font-medium tracking-[0.08em] text-ink">{order.orderNumber}</span>
            <span aria-hidden>·</span>
            <time dateTime={order.createdAt.toISOString()}>{formatDateTime(order.createdAt)}</time>
            <OrderStatusBadge status={order.status} />
          </div>
        </div>

        {/* Items + totals */}
        <section aria-labelledby="order-summary-heading" className="mt-12 border border-line">
          <h2
            id="order-summary-heading"
            className="border-b border-line bg-cream/60 px-6 py-4 font-serif text-xl font-medium text-ink"
          >
            Order Summary
          </h2>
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

        {/* Payment + address */}
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section aria-labelledby="order-payment-heading" className="border border-line p-6">
            <h2
              id="order-payment-heading"
              className="text-xs uppercase tracking-[0.2em] text-muted"
            >
              Payment
            </h2>
            <p className="mt-2 text-sm font-medium text-ink">
              {paymentMethodLabel(order.paymentMethod)}
            </p>
            {order.paymentMethod === "cod" ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Pay {formatBDT(order.total)} in cash when your order arrives.
              </p>
            ) : paymentPending ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {isGatewayMode
                  ? "Our team will contact you to complete payment securely."
                  : "We will verify your payment and confirm shortly."}
              </p>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-muted">Payment verified.</p>
            )}
            {trxId && (
              <p className="mt-1 text-xs text-muted">
                TrxID: <span className="tracking-[0.08em]">{trxId}</span>
              </p>
            )}
          </section>

          <section aria-labelledby="order-address-heading" className="border border-line p-6">
            <h2
              id="order-address-heading"
              className="text-xs uppercase tracking-[0.2em] text-muted"
            >
              Delivery Area
            </h2>
            <div className="mt-2 space-y-1 text-sm leading-relaxed">
              <p className="text-ink">{firstName}</p>
              <p className="text-muted">
                {order.district}, {order.division}
              </p>
              <p className="text-muted">{maskPhone(order.phone)}</p>
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-muted">
              Full address hidden for your privacy
            </p>
          </section>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
            className="inline-flex items-center justify-center rounded-none border border-ink px-8 py-4 text-[13px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
          >
            Track this order
          </Link>
          <Link
            href="/collections/all"
            className="inline-flex items-center justify-center rounded-none bg-emerald-900 px-8 py-4 text-[13px] font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
          >
            Continue shopping
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          Keep your order number and phone handy — you can track this order anytime.
        </p>
      </div>
    </div>
  );
}
