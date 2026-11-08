import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** CSV export of registered customers with order stats (admin only). */
export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    return new Response("Unauthorized", { status: 401 });
  }

  const rows = await db
    .select({
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      isBlocked: customers.isBlocked,
      createdAt: customers.createdAt,
      orderCount: sql<number>`(SELECT count(*) FROM orders WHERE orders.customer_id = customers.id)::int`,
      totalSpent: sql<number>`(SELECT coalesce(sum(orders.total), 0) FROM orders WHERE orders.customer_id = customers.id)::int`,
      lastOrderAt: sql<string | null>`(SELECT max(orders.created_at)::text FROM orders WHERE orders.customer_id = customers.id)`,
    })
    .from(customers)
    .orderBy(asc(customers.name));

  const header = "name,email,phone,registered,orders,totalSpent,lastOrder,blocked";
  const body = rows
    .map((c) =>
      [
        c.name,
        c.email,
        c.phone ?? "",
        c.createdAt.toISOString().slice(0, 10),
        String(c.orderCount),
        String(c.totalSpent),
        c.lastOrderAt ? c.lastOrderAt.slice(0, 10) : "",
        c.isBlocked ? "yes" : "no",
      ]
        .map(csvEscape)
        .join(",")
    )
    .join("\n");

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(`${header}\n${body}\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zevar-customers-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
