import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { deleteProduct, toggleProductActive } from "@/lib/actions/admin/products";
import { formatBDT } from "@/lib/utils";
import { ProductsCsvBar } from "@/components/admin/products-csv-bar";
import { RowToggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import {
  AdminPageHeader,
  AdminTable,
  EmptyRow,
  FlagBadge,
  Pagination,
  Td,
  Thumb,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Products" };

const PER_PAGE = 20;

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" && sp.category ? Number(sp.category) : null;
  const active = sp.active === "true" ? true : sp.active === "false" ? false : null;
  const page = Math.max(1, Number(sp.page) || 1);

  const conds: SQL[] = [];
  if (q) {
    const like = `%${q}%`;
    conds.push(or(ilike(products.name, like), ilike(products.sku, like)) as SQL);
  }
  if (category) conds.push(eq(products.categoryId, category) as SQL);
  if (active != null) conds.push(eq(products.isActive, active) as SQL);
  const where = conds.length ? and(...conds) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(where);
  const total = countRow?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const rows = await db
    .select({
      product: products,
      categoryName: categories.name,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(where)
    .orderBy(desc(products.createdAt))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);

  const categoryOptions = await db
    .select({ id: categories.id, name: categories.name, parentId: categories.parentId })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  const nameById = new Map(categoryOptions.map((c) => [c.id, c.name]));

  const filterParams = { q, category: category ?? undefined, active: active == null ? undefined : String(active) };
  const created = typeof sp.created === "string" ? sp.created : null;
  const updated = typeof sp.updated === "string" ? sp.updated : null;

  return (
    <div>
      <AdminPageHeader
        title="Products"
        subtitle={`${total} product${total === 1 ? "" : "s"} in the catalog`}
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 bg-emerald-900 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" aria-hidden />
            New product
          </Link>
        }
      />

      {created ? (
        <p className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Product “{created}” created.
        </p>
      ) : null}
      {updated ? (
        <p className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Product “{updated}” updated.
        </p>
      ) : null}

      <ProductsCsvBar />

      <form
        method="GET"
        className="mb-4 flex flex-wrap items-end gap-3 border border-line bg-white p-4"
        aria-label="Filter products"
      >
        <div>
          <label htmlFor="q" className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-muted">
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Name or SKU…"
            className="w-56 border border-line px-3 py-2 text-sm focus:border-emerald-900 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="category" className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-muted">
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={category ? String(category) : ""}
            className="w-48 border border-line bg-white px-3 py-2 text-sm focus:border-emerald-900 focus:outline-none"
          >
            <option value="">All categories</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId ? `${nameById.get(c.parentId) ?? ""} — ` : ""}
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="active" className="mb-1 block text-[11px] uppercase tracking-[0.14em] text-muted">
            Status
          </label>
          <select
            id="active"
            name="active"
            defaultValue={active == null ? "" : String(active)}
            className="w-36 border border-line bg-white px-3 py-2 text-sm focus:border-emerald-900 focus:outline-none"
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Hidden</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 border border-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          Filter
        </button>
        <Link
          href="/admin/products"
          className="px-2 py-2 text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          Reset
        </Link>
      </form>

      <AdminTable head={["", "Product", "Category", "Price", "Stock", "Flags", "Active", ""]}>
        {rows.length === 0 ? (
          <EmptyRow colSpan={8} message="No products match these filters." />
        ) : (
          rows.map(({ product: p, categoryName }) => (
            <tr key={p.id} className="transition-colors hover:bg-cream/60">
              <Td>
                <Thumb src={p.images?.[0]} alt={p.name} className="h-14 w-11" />
              </Td>
              <Td>
                <Link
                  href={`/admin/products/${p.id}`}
                  className="font-medium text-ink hover:text-emerald-900 hover:underline"
                >
                  {p.name}
                </Link>
                <span className="mt-0.5 block text-xs text-muted">SKU {p.sku}</span>
              </Td>
              <Td className="text-muted">{categoryName ?? "—"}</Td>
              <Td>
                <span className="font-medium text-ink">{formatBDT(p.price)}</span>
                {p.comparePrice && p.comparePrice > p.price ? (
                  <span className="ml-2 text-xs text-muted line-through">{formatBDT(p.comparePrice)}</span>
                ) : null}
              </Td>
              <Td>
                <span
                  className={
                    p.stock === 0
                      ? "font-semibold text-red-600"
                      : p.stock < 5
                        ? "font-semibold text-amber-600"
                        : "text-ink"
                  }
                >
                  {p.stock === 0 ? "Sold out" : p.stock}
                </span>
              </Td>
              <Td>
                <span className="flex flex-wrap gap-1">
                  {p.isFeatured ? <FlagBadge>Featured</FlagBadge> : null}
                  {p.isBestSeller ? <FlagBadge>Best seller</FlagBadge> : null}
                  {!p.isFeatured && !p.isBestSeller ? <span className="text-muted">—</span> : null}
                </span>
              </Td>
              <Td>
                <RowToggle
                  id={p.id}
                  value={p.isActive}
                  action={toggleProductActive}
                  label={`${p.isActive ? "Hide" : "Show"} ${p.name}`}
                />
              </Td>
              <Td>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/products/${p.id}`}
                    aria-label={`Edit ${p.name}`}
                    className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                  <ConfirmButton
                    id={p.id}
                    action={deleteProduct}
                    confirm={`Delete “${p.name}”? This cannot be undone.`}
                    ariaLabel={`Delete ${p.name}`}
                    className="h-8 w-8"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </ConfirmButton>
                </div>
              </Td>
            </tr>
          ))
        )}
      </AdminTable>

      <Pagination basePath="/admin/products" page={page} totalPages={totalPages} params={filterParams} />
    </div>
  );
}
