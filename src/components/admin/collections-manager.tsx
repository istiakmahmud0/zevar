"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/utils";
import {
  deleteCollection,
  saveCollection,
  toggleCollectionActive,
} from "@/lib/actions/admin/collections";
import {
  COLLECTION_TYPES,
  type CollectionPayload,
  type CollectionType,
} from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { AdminTable, EmptyRow, FormGrid, FormRow, StatusBadge, Td, Thumb } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

const TYPE_LABELS: Record<CollectionType, string> = {
  manual: "Manual (hand-picked)",
  new: "New arrivals",
  bestseller: "Best sellers",
  featured: "Featured products",
  category: "Category",
  sale: "On sale",
};

export interface CollectionRow {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  type: CollectionType;
  categoryId: number | null;
  limitCount: number;
  image: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  productIds: number[];
}

export interface PickerProduct {
  id: number;
  name: string;
  sku: string;
  image: string | null;
}

export function CollectionsManager({
  collections,
  products,
  categories,
}: {
  collections: CollectionRow[];
  products: PickerProduct[];
  categories: { id: number; name: string; parentName: string | null }[];
}) {
  const [editing, setEditing] = useState<CollectionPayload | null>(null);
  const [open, setOpen] = useState(false);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  function openCreate() {
    setEditing({
      title: "",
      slug: "",
      description: "",
      image: null,
      type: "manual",
      categoryId: null,
      limitCount: 12,
      sortOrder: collections.length,
      isActive: true,
      productIds: [],
    });
    setOpen(true);
  }

  function openEdit(row: CollectionRow) {
    setEditing({
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description ?? "",
      image: row.image,
      type: row.type,
      categoryId: row.categoryId,
      limitCount: row.limitCount,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      productIds: row.productIds,
    });
    setOpen(true);
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-emerald-900 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          New collection
        </button>
      </div>

      <AdminTable head={["", "Collection", "Type", "Products", "Order", "Active", ""]}>
        {collections.length === 0 ? (
          <EmptyRow colSpan={7} message="No collections yet." />
        ) : (
          collections.map((row) => (
            <tr key={row.id} className="transition-colors hover:bg-cream/60">
              <Td>
                <Thumb src={row.image} alt="" className="h-12 w-12" />
              </Td>
              <Td>
                <span className="font-medium text-ink">{row.title}</span>
                <span className="mt-0.5 block text-xs text-muted">/{row.slug}</span>
              </Td>
              <Td>
                <StatusBadge tone="gold" label={TYPE_LABELS[row.type]} />
              </Td>
              <Td className="text-muted">
                {row.type === "manual" ? row.productIds.length : row.productCount}
              </Td>
              <Td className="text-muted">{row.sortOrder}</Td>
              <Td>
                <RowToggle
                  id={row.id}
                  value={row.isActive}
                  action={toggleCollectionActive}
                  label={`${row.isActive ? "Hide" : "Show"} ${row.title}`}
                />
              </Td>
              <Td>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    aria-label={`Edit ${row.title}`}
                    className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <ConfirmButton
                    id={row.id}
                    action={deleteCollection}
                    confirm={`Delete collection “${row.title}”?`}
                    ariaLabel={`Delete ${row.title}`}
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

      <CollectionModal
        open={open}
        onClose={() => setOpen(false)}
        payload={editing}
        products={products}
        categories={categories}
        productById={productById}
      />
    </div>
  );
}

function CollectionModal({
  open,
  onClose,
  payload,
  products,
  categories,
  productById,
}: {
  open: boolean;
  onClose: () => void;
  payload: CollectionPayload | null;
  products: PickerProduct[];
  categories: { id: number; name: string; parentName: string | null }[];
  productById: Map<number, PickerProduct>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string[]>([]);
  const [type, setType] = useState<CollectionType>("manual");
  const [categoryId, setCategoryId] = useState("");
  const [limitCount, setLimitCount] = useState("12");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [productIds, setProductIds] = useState<number[]>([]);
  const [pickerSearch, setPickerSearch] = useState("");
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setTitle(payload.title);
    setSlug(payload.slug);
    setSlugLocked(Boolean(payload.id));
    setDescription(payload.description ?? "");
    setImage(payload.image ? [payload.image] : []);
    setType(payload.type);
    setCategoryId(payload.categoryId ? String(payload.categoryId) : "");
    setLimitCount(String(payload.limitCount));
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    setProductIds(payload.productIds);
    setPickerSearch("");
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  const pickerResults = useMemo(() => {
    const term = pickerSearch.trim().toLowerCase();
    const selected = new Set(productIds);
    return products
      .filter((p) => (term ? p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) : true))
      .filter((p) => term || !selected.has(p.id))
      .slice(0, 12);
  }, [products, pickerSearch, productIds]);

  function togglePicked(id: number, on: boolean) {
    setProductIds((prev) => (on ? [...prev, id] : prev.filter((p) => p !== id)));
  }

  function movePicked(index: number, dir: -1 | 1) {
    setProductIds((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveCollection({
        ...payload,
        title: title.trim(),
        slug: slug.trim(),
        description,
        image: image[0] ?? null,
        type,
        categoryId: categoryId ? Number(categoryId) : null,
        limitCount: Number(limitCount || 12),
        sortOrder: Number(sortOrder || 0),
        isActive,
        productIds: type === "manual" ? productIds : [],
      });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Saved.");
        onClose();
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payload?.id ? `Edit “${payload.title}”` : "New collection"}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex items-center gap-2 bg-emerald-900 px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="h-3.5 w-3.5" aria-hidden />}
            Save
          </button>
        </>
      }
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <FormGrid>
        <FormRow label="Title" required>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugLocked) setSlug(slugify(e.target.value));
            }}
          />
        </FormRow>
        <FormRow label="URL slug" required>
          <input
            className={inputCls}
            value={slug}
            onChange={(e) => {
              setSlugLocked(true);
              setSlug(e.target.value);
            }}
          />
        </FormRow>
        <FormRow label="Type" required hint="How products are pulled into this collection.">
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as CollectionType)}>
            {COLLECTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </FormRow>
        {type === "category" ? (
          <FormRow label="Source category" required>
            <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">— Choose —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parentName ? `${c.parentName} — ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </FormRow>
        ) : null}
        <FormRow label="Max products" hint="Upper bound rendered from this collection.">
          <input
            className={inputCls}
            type="number"
            min={1}
            max={48}
            value={limitCount}
            onChange={(e) => setLimitCount(e.target.value)}
          />
        </FormRow>
        <FormRow label="Sort order">
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>

      <div className="mt-4">
        <FormRow label="Description">
          <textarea
            className={`${inputCls} min-h-20 resize-y`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormRow>
      </div>

      <div className="mt-4">
        <ImageUploader
          value={image}
          onChange={setImage}
          label="Collection image"
          max={1}
          aspect="aspect-[4/3]"
        />
      </div>

      {type === "manual" ? (
        <div className="mt-5 border border-line bg-cream/40 p-4">
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Products in this collection (in order)
          </h3>

          {productIds.length === 0 ? (
            <p className="mb-3 text-sm text-muted">Nothing picked yet — search below to add products.</p>
          ) : (
            <ol className="mb-4 space-y-2">
              {productIds.map((id, i) => {
                const p = productById.get(id);
                return (
                  <li key={id} className="flex items-center gap-3 border border-line bg-white px-3 py-2">
                    <Thumb src={p?.image} alt="" className="h-10 w-8" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{p?.name ?? `Product #${id}`}</p>
                      <p className="text-xs text-muted">{p?.sku}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => movePicked(i, -1)}
                        disabled={i === 0}
                        aria-label={`Move ${p?.name ?? "product"} up`}
                        className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePicked(i, 1)}
                        disabled={i === productIds.length - 1}
                        aria-label={`Move ${p?.name ?? "product"} down`}
                        className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePicked(id, false)}
                        aria-label={`Remove ${p?.name ?? "product"}`}
                        className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-red-600 hover:text-red-600"
                      >
                        <X className="h-3 w-3" aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              className={`${inputCls} pl-9`}
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Search products by name or SKU…"
              aria-label="Search products to add"
            />
          </div>
          {pickerSearch ? (
            <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto border border-line bg-white">
              {pickerResults.length === 0 ? (
                <li className="px-3 py-4 text-sm text-muted">No products match “{pickerSearch}”.</li>
              ) : (
                pickerResults.map((p) => {
                  const checked = productIds.includes(p.id);
                  return (
                    <li key={p.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-cream/60">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => togglePicked(p.id, e.target.checked)}
                          className="h-4 w-4 accent-[#0b3c2e]"
                          aria-label={`Include ${p.name}`}
                        />
                        <Thumb src={p.image} alt="" className="h-10 w-8" />
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">{p.name}</span>
                        <span className="text-xs text-muted">{p.sku}</span>
                      </label>
                    </li>
                  );
                })
              )}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Visible on storefront</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Collection visible" />
      </div>
    </Modal>
  );
}
