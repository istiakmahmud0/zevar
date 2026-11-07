"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/utils";
import {
  deleteBrand,
  deleteCategory,
  saveBrand,
  saveCategory,
  toggleBrandActive,
  toggleCategoryActive,
} from "@/lib/actions/admin/categories";
import type { BrandPayload, CategoryPayload } from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { FormGrid, FormRow, Thumb } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string | null;
  image: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  childCount: number;
}

export interface BrandRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export function CategoriesManager({
  categories,
  brands,
}: {
  categories: CategoryRow[];
  brands: BrandRow[];
}) {
  const [tab, setTab] = useState<"categories" | "brands">("categories");

  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-line" role="tablist" aria-label="Catalog structure">
        {(
          [
            ["categories", `Categories (${categories.length})`],
            ["brands", `Brands (${brands.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
              tab === key
                ? "border-emerald-900 text-emerald-900"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "categories" ? <CategoriesTab categories={categories} /> : <BrandsTab brands={brands} />}
    </div>
  );
}

/* ----------------------------- Categories ----------------------------- */

function CategoriesTab({ categories }: { categories: CategoryRow[] }) {
  const [editing, setEditing] = useState<CategoryPayload | null>(null);
  const [open, setOpen] = useState(false);

  const ordered = useMemo(() => {
    const tops = categories.filter((c) => c.parentId == null);
    const out: { row: CategoryRow; depth: number }[] = [];
    for (const top of tops) {
      out.push({ row: top, depth: 0 });
      for (const child of categories.filter((c) => c.parentId === top.id)) {
        out.push({ row: child, depth: 1 });
      }
    }
    // safety: orphans (parent deleted unexpectedly)
    const seen = new Set(out.map((o) => o.row.id));
    for (const c of categories) if (!seen.has(c.id)) out.push({ row: c, depth: 0 });
    return out;
  }, [categories]);

  const tops = categories.filter((c) => c.parentId == null);

  function openCreate() {
    setEditing({
      name: "",
      slug: "",
      parentId: null,
      description: "",
      image: null,
      sortOrder: tops.length,
      isActive: true,
    });
    setOpen(true);
  }

  function openEdit(row: CategoryRow) {
    setEditing({
      id: row.id,
      name: row.name,
      slug: row.slug,
      parentId: row.parentId,
      description: row.description ?? "",
      image: row.image,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    });
    setOpen(true);
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-emerald-900 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          New category
        </button>
      </div>

      <ul className="divide-y divide-line border border-line bg-white">
        {ordered.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">
            No categories yet — create your first top-level category.
          </li>
        ) : null}
        {ordered.map(({ row, depth }) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60"
            style={{ paddingLeft: depth ? `${1 + depth * 2}rem` : undefined }}
          >
            <Thumb src={row.image} alt="" className="h-10 w-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">
                {depth ? "└ " : ""}
                {row.name}
              </p>
              <p className="truncate text-xs text-muted">
                /{row.slug} · {row.productCount} product{row.productCount === 1 ? "" : "s"}
                {row.childCount ? ` · ${row.childCount} sub${row.childCount === 1 ? "" : "s"}` : ""} · order{" "}
                {row.sortOrder}
              </p>
            </div>
            <RowToggle
              id={row.id}
              value={row.isActive}
              action={toggleCategoryActive}
              label={`${row.isActive ? "Hide" : "Show"} ${row.name}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={`Edit ${row.name}`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <ConfirmButton
                id={row.id}
                action={deleteCategory}
                confirm={`Delete “${row.name}”?`}
                ariaLabel={`Delete ${row.name}`}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <CategoryModal
        open={open}
        onClose={() => setOpen(false)}
        payload={editing}
        tops={tops}
      />
    </div>
  );
}

function CategoryModal({
  open,
  onClose,
  payload,
  tops,
}: {
  open: boolean;
  onClose: () => void;
  payload: CategoryPayload | null;
  tops: CategoryRow[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [parentId, setParentId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  // Sync form state when a different payload opens the modal.
  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setName(payload.name);
    setSlug(payload.slug);
    setSlugLocked(Boolean(payload.id));
    setParentId(payload.parentId ? String(payload.parentId) : "");
    setDescription(payload.description ?? "");
    setImage(payload.image ? [payload.image] : []);
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveCategory({
        ...payload,
        name: name.trim(),
        slug: slug.trim(),
        parentId: parentId ? Number(parentId) : null,
        description,
        image: image[0] ?? null,
        sortOrder: Number(sortOrder || 0),
        isActive,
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
      title={payload?.id ? `Edit “${payload.name}”` : "New category"}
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
        <FormRow label="Name" required>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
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
        <FormRow label="Parent category" hint="Leave empty for a top-level category.">
          <select className={inputCls} value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">— Top level —</option>
            {tops
              .filter((t) => t.id !== payload?.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </FormRow>
        <FormRow label="Sort order">
          <input
            className={inputCls}
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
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
          label="Category image"
          max={1}
          aspect="aspect-square"
          hint="Shown on shop-by-category tiles."
        />
      </div>

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Visible on storefront</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Category visible" />
      </div>
    </Modal>
  );
}

/* ------------------------------- Brands ------------------------------- */

function BrandsTab({ brands }: { brands: BrandRow[] }) {
  const [editing, setEditing] = useState<BrandPayload | null>(null);
  const [open, setOpen] = useState(false);

  function openCreate() {
    setEditing({
      name: "",
      slug: "",
      description: "",
      logo: null,
      sortOrder: brands.length,
      isActive: true,
    });
    setOpen(true);
  }

  function openEdit(row: BrandRow) {
    setEditing({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description ?? "",
      logo: row.logo,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    });
    setOpen(true);
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-emerald-900 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          New brand
        </button>
      </div>

      <ul className="divide-y divide-line border border-line bg-white">
        {brands.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">No brands yet.</li>
        ) : null}
        {brands.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60">
            <Thumb src={row.logo} alt="" className="h-10 w-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{row.name}</p>
              <p className="truncate text-xs text-muted">
                /{row.slug} · {row.productCount} product{row.productCount === 1 ? "" : "s"} · order {row.sortOrder}
              </p>
            </div>
            <RowToggle
              id={row.id}
              value={row.isActive}
              action={toggleBrandActive}
              label={`${row.isActive ? "Hide" : "Show"} ${row.name}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={`Edit ${row.name}`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <ConfirmButton
                id={row.id}
                action={deleteBrand}
                confirm={`Delete “${row.name}”?`}
                ariaLabel={`Delete ${row.name}`}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <BrandModal open={open} onClose={() => setOpen(false)} payload={editing} />
    </div>
  );
}

function BrandModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: BrandPayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setName(payload.name);
    setSlug(payload.slug);
    setSlugLocked(Boolean(payload.id));
    setDescription(payload.description ?? "");
    setLogo(payload.logo ? [payload.logo] : []);
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveBrand({
        ...payload,
        name: name.trim(),
        slug: slug.trim(),
        description,
        logo: logo[0] ?? null,
        sortOrder: Number(sortOrder || 0),
        isActive,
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
      title={payload?.id ? `Edit “${payload.name}”` : "New brand"}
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
        <FormRow label="Name" required>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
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
        <ImageUploader value={logo} onChange={setLogo} label="Logo" max={1} aspect="aspect-square" />
      </div>

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Visible on storefront</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Brand visible" />
      </div>
    </Modal>
  );
}
