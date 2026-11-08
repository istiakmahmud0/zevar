import { getAdminSession } from "@/lib/auth";
import { productsTemplateCsv } from "@/lib/admin-csv";

/** Downloads the product CSV template (with example rows) — admin only. */
export async function GET() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    return new Response("Unauthorized", { status: 401 });
  }

  return new Response(productsTemplateCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="zevar-products-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
