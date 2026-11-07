import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, gte, ne, sql } from "drizzle-orm";
import { AlertTriangle } from "lucide-react";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import type { OrderStatus, PaymentStatus } from "@/lib/actions/admin/types";
import { formatBDT, formatDateTime } from "@/lib/utils";
import {
  AdminTable,
  AdminPageHeader,
  Card,
  EmptyRow,
  StatCard,
  StatusBadge,
  Td,
  Thumb,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  await requireAdminPage();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [todayRevenueRow, totalOrdersRow, pendingRow, productCountRow, lowStock, recentOrders] =
    await Promise.all([
      db
        .select({ sum: sql<number>`COALESCE(SUM(${orders.total}), 0)::int` })
        .from(orders)
        .where(and(ne(orders.paymentStatus, "failed"), gte(orders.createdAt, startOfToday))),
      db.select({ count: sql<number>`count(*)::int` }).from(orders),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .where(eq(orders.status, "pending")),
      db.select({ count: sql<number>`count(*)::int` }).from(products),
      db
        .select({
          id: products.id,
          name: products.name,
          sku: products.sku,
          stock: products.stock,
          images: products.images,
        })
        .from(products)
        .where(and(eq(products.isActive, true), sql`${products.stock} <= 5`))
        .orderBy(asc(products.stock))
        .limit(8),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8),
    ]);

  const todayRevenue = todayRevenueRow[0]?.sum ?? 0;
  const totalOrders = totalOrdersRow[0]?.count ?? 0;
  const pendingOrders = pendingRow[0]?.count ?? 0;
  const productCount = productCountRow[0]?.count ?? 0;

  return (
    <div>
      <AdminPageHeader title="Dashboard" subtitle="Today at Zevar by Zahid" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's revenue"
          value={formatBDT(todayRevenue)}
          hint="Excludes failed payments"
          href="/admin/orders"
        />
        <StatCard label="Total orders" value={String(totalOrders)} href="/admin/orders" />
        <StatCard
          label="Pending orders"
          value={String(pendingOrders)}
          hint={pendingOrders > 0 ? "Needs confirmation" : "All caught up"}
          href="/admin/orders?status=pending"
        />
        <StatCard label="Products" value={String(productCount)} href="/admin/products" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title="Recent orders" bodyClassName="p-0" className="h-full">
            <AdminTable head={["Order", "Customer", "Total", "Payment", "Status", "Date"]} className="border-0">
              {recentOrders.length === 0 ? (
                <EmptyRow colSpan={6} message="No orders yet — they will appear here as customers check out." />
              ) : (
                recentOrders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-cream/60">
                    <Td>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-medium text-ink hover:text-emerald-900 hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                    </Td>
                    <Td className="text-ink">{o.customerName}</Td>
                    <Td className="font-medium text-ink">{formatBDT(o.total)}</Td>
                    <Td>
                      <StatusBadge tone={o.paymentStatus as PaymentStatus} />
                    </Td>
                    <Td>
                      <StatusBadge tone={o.status as OrderStatus} />
                    </Td>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(o.createdAt)}</Td>
                  </tr>
                ))
              )}
            </AdminTable>
          </Card>
        </div>

        <Card
          title="Low stock"
          actions={
            <Link href="/admin/products" className="text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline">
              All products
            </Link>
          }
        >
          {lowStock.length === 0 ? (
            <p className="text-sm text-muted">No active products at 5 or fewer units. Nicely stocked.</p>
          ) : (
            <ul className="space-y-3">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Thumb src={p.images?.[0]} alt="" className="h-12 w-10" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="block truncate text-sm font-medium text-ink hover:text-emerald-900 hover:underline"
                    >
                      {p.name}
                    </Link>
                    <span className="text-xs text-muted">{p.sku}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      p.stock === 0 ? "text-red-600" : "text-amber-600"
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {p.stock === 0 ? "Sold out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
