import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { Heart, MapPin } from "lucide-react";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth";
import { OrderStatusBadge } from "@/components/cart/order-tracker";
import { formatBDT, formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My Account",
  description: "Your Zevar by Zahid account — orders, addresses and wishlist.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const customer = await getCustomerSession();
  if (!customer) redirect("/account/login");

  const recentOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.customerId, customer.id))
    .orderBy(desc(orders.createdAt))
    .limit(10);

  const itemRows = recentOrders.length
    ? await db
        .select({ orderId: orderItems.orderId, qty: orderItems.qty })
        .from(orderItems)
        .where(inArray(orderItems.orderId, recentOrders.map((o) => o.id)))
    : [];
  const countByOrder = new Map<number, number>();
  for (const row of itemRows) {
    countByOrder.set(row.orderId, (countByOrder.get(row.orderId) ?? 0) + row.qty);
  }

  return (
    <div className="space-y-12">
      {/* Overview */}
      <section aria-labelledby="account-overview-heading">
        <h2 id="account-overview-heading" className="font-serif text-2xl font-medium text-ink">
          Overview
        </h2>
        <div className="mt-4 border border-line bg-cream/40 p-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-muted">Name</dt>
              <dd className="mt-1 font-medium text-ink">{customer.name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-muted">Email</dt>
              <dd className="mt-1 break-all text-ink">{customer.email}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-muted">Member since</dt>
              <dd className="mt-1 text-ink">{formatDate(customer.createdAt)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/account/addresses"
              className="inline-flex items-center gap-2 border border-ink px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden /> Manage addresses
            </Link>
            <Link
              href="/wishlist"
              className="inline-flex items-center gap-2 border border-ink px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <Heart className="h-3.5 w-3.5" aria-hidden /> View wishlist
            </Link>
          </div>
        </div>
      </section>

      {/* Orders */}
      <section id="orders" aria-labelledby="account-orders-heading" className="scroll-mt-28">
        <h2 id="account-orders-heading" className="font-serif text-2xl font-medium text-ink">
          Recent Orders
        </h2>
        {recentOrders.length === 0 ? (
          <div className="mt-4 border border-dashed border-line px-6 py-12 text-center">
            <p className="text-sm text-muted">You have not placed any orders yet.</p>
            <Link
              href="/collections/all"
              className="link-underline mt-4 inline-block text-xs uppercase tracking-[0.18em] text-ink"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line border border-line">
            {recentOrders.map((order) => {
              const count = countByOrder.get(order.id) ?? 0;
              return (
                <li key={order.id}>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-cream/50"
                  >
                    <div>
                      <p className="text-sm font-medium tracking-[0.06em] text-ink">
                        {order.orderNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatDate(order.createdAt)} · {count} {count === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <OrderStatusBadge status={order.status} />
                      <span className="text-sm font-medium text-ink">
                        {formatBDT(order.total)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Wishlist hint */}
      <Link
        href="/wishlist"
        className="block border border-line bg-cream/40 p-6 transition-colors hover:border-ink"
      >
        <p className="text-xs uppercase tracking-[0.25em] text-gold-500">Wishlist</p>
        <p className="mt-2 text-sm text-muted">
          See the pieces you saved — they may sell out soon.
        </p>
      </Link>
    </div>
  );
}
