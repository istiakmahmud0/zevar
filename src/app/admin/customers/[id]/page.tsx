import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { db } from "@/db";
import { customerAddresses, customers, orders } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { toggleCustomerBlocked } from "@/lib/actions/admin/customers";
import type { OrderStatus, PaymentStatus } from "@/lib/actions/admin/types";
import { formatBDT, formatDate, formatDateTime } from "@/lib/utils";
import { RowToggle } from "@/components/admin/toggle";
import {
  AdminPageHeader,
  AdminTable,
  Card,
  EmptyRow,
  StatusBadge,
  Td,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Customer detail" };

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId) || customerId <= 0) notFound();

  const [customer] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!customer) notFound();

  const [addresses, orderRows, spentRow] = await Promise.all([
    db
      .select()
      .from(customerAddresses)
      .where(eq(customerAddresses.customerId, customerId))
      .orderBy(desc(customerAddresses.isDefault), desc(customerAddresses.createdAt)),
    db
      .select()
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt))
      .limit(50),
    db
      .select({
        total: sql<number>`COALESCE(SUM(${orders.total}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(eq(orders.customerId, customerId)),
  ]);

  return (
    <div>
      <AdminPageHeader
        title={customer.name}
        subtitle={`Customer since ${formatDate(customer.createdAt)} · ${spentRow[0]?.count ?? 0} order${
          (spentRow[0]?.count ?? 0) === 1 ? "" : "s"
        } · ${formatBDT(spentRow[0]?.total ?? 0)} lifetime`}
        actions={
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-[0.14em] text-muted">
                {customer.isBlocked ? "Blocked" : "Active"}
              </span>
              <RowToggle
                id={customer.id}
                value={!customer.isBlocked}
                action={toggleCustomerBlocked}
                label={customer.isBlocked ? "Unblock customer" : "Block customer"}
              />
            </div>
            <Link
              href="/admin/customers"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              All customers
            </Link>
          </div>
        }
      />

      {customer.isBlocked ? (
        <p className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          This customer is blocked and cannot sign in or place orders.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Orders (${orderRows.length})`} bodyClassName="p-0">
            <AdminTable head={["Order", "Date", "Total", "Payment", "Status"]} className="border-0">
              {orderRows.length === 0 ? (
                <EmptyRow colSpan={5} message="No orders from this customer yet." />
              ) : (
                orderRows.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-cream/60">
                    <Td>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-medium text-ink hover:text-emerald-900 hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(o.createdAt)}</Td>
                    <Td className="font-medium text-ink">{formatBDT(o.total)}</Td>
                    <Td>
                      <StatusBadge tone={o.paymentStatus as PaymentStatus} />
                    </Td>
                    <Td>
                      <StatusBadge tone={o.status as OrderStatus} />
                    </Td>
                  </tr>
                ))
              )}
            </AdminTable>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Contact">
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2 text-ink">
                <Mail className="h-4 w-4 text-muted" aria-hidden />
                {customer.email}
              </p>
              {customer.phone ? (
                <p className="flex items-center gap-2 text-ink">
                  <Phone className="h-4 w-4 text-muted" aria-hidden />
                  {customer.phone}
                </p>
              ) : null}
            </div>
          </Card>

          <Card title={`Addresses (${addresses.length})`}>
            {addresses.length === 0 ? (
              <p className="text-sm text-muted">No saved addresses.</p>
            ) : (
              <ul className="space-y-3">
                {addresses.map((a) => (
                  <li key={a.id} className="border border-line bg-cream/40 p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium text-ink">
                      {a.label}
                      {a.isDefault ? <StatusBadge tone="active" label="Default" /> : null}
                    </p>
                    <p className="mt-1 not-italic text-muted">
                      {a.fullName} · {a.phone}
                    </p>
                    <p className="mt-0.5 text-ink">{a.addressLine}</p>
                    <p className="text-ink">
                      {a.district}, {a.division}
                      {a.postcode ? ` ${a.postcode}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
