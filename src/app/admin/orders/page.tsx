import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Download, Search } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/lib/actions/admin/types";
import { formatBDT, formatDateTime } from "@/lib/utils";
import {
  AdminPageHeader,
  AdminTable,
  EmptyRow,
  Pagination,
  StatusBadge,
  Td,
  buildQuery,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Orders" };

const PER_PAGE = 20;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const statusParam = typeof sp.status === "string" ? sp.status : "";
  const status = (["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const).includes(
    statusParam as OrderStatus
  )
    ? (statusParam as OrderStatus)
    : null;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.page) || 1);

  // Status counts for the tabs.
  const countRows = await db
    .select({ status: orders.status, count: sql<number>`count(*)::int` })
    .from(orders)
    .groupBy(orders.status);
  const counts = new Map(countRows.map((r) => [r.status as string, r.count]));
  const allCount = countRows.reduce((sum, r) => sum + r.count, 0);

  const conds: SQL[] = [];
  if (status) conds.push(eq(orders.status, status) as SQL);
  if (q) {
    const like = `%${q}%`;
    conds.push(
      or(ilike(orders.orderNumber, like), ilike(orders.phone, like), ilike(orders.customerName, like)) as SQL
    );
  }
  const where = conds.length ? and(...conds) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(where);
  const total = countRow?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const rows = await db
    .select()
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);

  const tabs: { key: string; label: string; count: number }[] = [
    { key: "", label: "All", count: allCount },
    { key: "pending", label: "Pending", count: counts.get("pending") ?? 0 },
    { key: "confirmed", label: "Confirmed", count: counts.get("confirmed") ?? 0 },
    { key: "processing", label: "Processing", count: counts.get("processing") ?? 0 },
    { key: "shipped", label: "Shipped", count: counts.get("shipped") ?? 0 },
    { key: "delivered", label: "Delivered", count: counts.get("delivered") ?? 0 },
    { key: "cancelled", label: "Cancelled", count: counts.get("cancelled") ?? 0 },
  ];

  const filterParams = { status: statusParam, q };

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        subtitle={`${allCount} order${allCount === 1 ? "" : "s"} in total`}
        actions={
          <a
            href={`/admin/orders/export${status ? `?status=${status}` : ""}`}
            download
            className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export CSV{status ? ` (${status})` : ""}
          </a>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by status">
        {tabs.map((t) => {
          const active = statusParam === t.key || (!statusParam && t.key === "");
          return (
            <Link
              key={t.key || "all"}
              href={buildQuery("/admin/orders", { q }, { status: t.key })}
              role="tab"
              aria-selected={active}
              className={`border px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                active
                  ? "border-emerald-900 bg-emerald-900 text-white"
                  : "border-line bg-white text-muted hover:border-emerald-900 hover:text-emerald-900"
              }`}
            >
              {t.label}
              <span className={`ml-2 ${active ? "text-gold-300" : "text-muted"}`}>{t.count}</span>
            </Link>
          );
        })}
      </div>

      <form method="GET" className="mb-4 flex flex-wrap items-end gap-3 border border-line bg-white p-4" aria-label="Search orders">
        <input type="hidden" name="status" value={statusParam} />
        <div>
          <label htmlFor="order-q" className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-muted">
            Search
          </label>
          <input
            id="order-q"
            name="q"
            defaultValue={q}
            placeholder="Order number, phone or customer name…"
            className="w-72 border border-line px-3 py-2 text-sm focus:border-emerald-900 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 border border-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          Search
        </button>
        <Link
          href={buildQuery("/admin/orders", {}, { status: statusParam })}
          className="px-2 py-2 text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          Reset
        </Link>
      </form>

      <AdminTable
        head={["Order", "Customer", "Phone", "Total", "Payment", "Status", "Date", ""]}
      >
        {rows.length === 0 ? (
          <EmptyRow colSpan={8} message="No orders match these filters." />
        ) : (
          rows.map((o) => (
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
              <Td className="text-muted">{o.phone}</Td>
              <Td className="font-medium text-ink">{formatBDT(o.total)}</Td>
              <Td>
                <span className="flex flex-col items-start gap-1">
                  <span className="text-xs uppercase tracking-wider text-muted">
                    {(o.paymentMethod as PaymentMethod) === "cod" ? "COD" : o.paymentMethod}
                  </span>
                  <StatusBadge tone={o.paymentStatus as PaymentStatus} />
                </span>
              </Td>
              <Td>
                <StatusBadge tone={o.status as OrderStatus} />
              </Td>
              <Td className="whitespace-nowrap text-muted">{formatDateTime(o.createdAt)}</Td>
              <Td>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline"
                >
                  View
                </Link>
              </Td>
            </tr>
          ))
        )}
      </AdminTable>

      <Pagination basePath="/admin/orders" page={page} totalPages={totalPages} params={filterParams} />
    </div>
  );
}
