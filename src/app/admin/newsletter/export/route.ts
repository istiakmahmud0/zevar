import { desc } from "drizzle-orm";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** CSV export of all newsletter subscribers (admin only). */
export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    return new Response("Unauthorized", { status: 401 });
  }

  const rows = await db
    .select()
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.createdAt));

  const header = "email,source,subscribed_at";
  const body = rows
    .map((r) =>
      [csvEscape(r.email), csvEscape(r.source), r.createdAt.toISOString()].join(",")
    )
    .join("\n");
  const csv = `${header}\n${body}\n`;

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zevar-newsletter-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
