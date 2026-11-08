import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, ilike, or, sql, type SQL } from "drizzle-orm";
import { Search, User, Download } from "lucide-react";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { toggleCustomerBlocked } from "@/lib/actions/admin/customers";
import { formatDate } from "@/lib/utils";
import { RowToggle } from "@/components/admin/toggle";
import {
  AdminPageHeader,
  AdminTable,
  EmptyRow,
  Pagination,
  StatusBadge,
  Td,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Customers" };

const PER_PAGE = 20;

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const conds: SQL[] = [];
  if (q) {
    const like = `%${q}%`;
    conds.push(
      or(ilike(customers.name, like), ilike(customers.email, like), ilike(customers.phone, like)) as SQL
    );
  }
  const where = conds.length ? and(...conds) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers)
    .where(where);
  const total = countRow?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const rows = await db
    .select({
      customer: customers,
      orderCount: sql<number>`(SELECT count(*) FROM orders WHERE orders.customer_id = customers.id)::int`,
      lastOrderAt: sql<string | null>`(SELECT max(created_at)::text FROM orders WHERE orders.customer_id = customers.id)`,
    })
    .from(customers)
    .where(where)
    .orderBy(desc(customers.createdAt))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        subtitle={`${total} registered customer${total === 1 ? "" : "s"}`}
        actions={
          <a
            href="/admin/customers/export"
            download
            className="inline-flex items-center gap-2 border border-ink px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export CSV
          </a>
        }
      />

      <form
        method="GET"
        className="mb-4 flex flex-wrap items-end gap-3 border border-line bg-white p-4"
        aria-label="Search customers"
      >
        <div>
          <label htmlFor="customer-q" className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-muted">
            Search
          </label>
          <input
            id="customer-q"
            name="q"
            defaultValue={q}
            placeholder="Name, email or phone…"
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
          href="/admin/customers"
          className="px-2 py-2 text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          Reset
        </Link>
      </form>

      <AdminTable head={["Customer", "Phone", "Orders", "Last order", "Joined", "Active", ""]}>
        {rows.length === 0 ? (
          <EmptyRow colSpan={7} message="No customers match this search." />
        ) : (
          rows.map(({ customer: c, orderCount, lastOrderAt }) => (
            <tr key={c.id} className="transition-colors hover:bg-cream/60">
              <Td>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center border border-line bg-cream text-muted">
                    <User className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="font-medium text-ink hover:text-emerald-900 hover:underline"
                    >
                      {c.name}
                    </Link>
                    <span className="block text-xs text-muted">{c.email}</span>
                  </div>
                </div>
              </Td>
              <Td className="text-muted">{c.phone ?? "—"}</Td>
              <Td>
                <span className={orderCount > 0 ? "font-medium text-ink" : "text-muted"}>{orderCount}</span>
              </Td>
              <Td className="whitespace-nowrap text-muted">
                {lastOrderAt ? formatDate(lastOrderAt) : "—"}
              </Td>
              <Td className="whitespace-nowrap text-muted">{formatDate(c.createdAt)}</Td>
              <Td>
                <RowToggle
                  id={c.id}
                  value={!c.isBlocked}
                  action={toggleCustomerBlocked}
                  label={c.isBlocked ? `Unblock ${c.name}` : `Block ${c.name}`}
                />
                {c.isBlocked ? (
                  <span className="ml-2">
                    <StatusBadge tone="failed" label="Blocked" />
                  </span>
                ) : null}
              </Td>
              <Td>
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline"
                >
                  View
                </Link>
              </Td>
            </tr>
          ))
        )}
      </AdminTable>

      <Pagination basePath="/admin/customers" page={page} totalPages={totalPages} params={{ q }} />
    </div>
  );
}
