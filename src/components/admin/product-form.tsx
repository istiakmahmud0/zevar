"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import { createProduct, updateProduct } from "@/lib/actions/admin/products";
import {
  GENDERS,
  type Gender,
  type ProductPayload,
  type SpecRow,
  type VariantRow,
} from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { Toggle } from "@/components/admin/toggle";
import { Card, FormGrid, FormRow } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export interface ProductFormProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  categoryId: number | null;
  brandId: number | null;
  gender: Gender;
  price: number;
  comparePrice: number | null;
  stock: number;
  images: string[];
  specs: SpecRow[];
  tags: string[];
  colorIds: number[];
  variants: VariantRow[];
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ProductFormRefs {
  categories: { id: number; name: string; parentName: string | null }[];
  brands: { id: number; name: string }[];
  colors: { id: number; name: string; hex: string }[];
}

export function ProductForm({
  mode,
  product,
  refs,
}: {
  mode: "create" | "edit";
  product?: ProductFormProduct;
  refs: ProductFormRefs;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugLocked, setSlugLocked] = useState(mode === "edit");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [categoryId, setCategoryId] = useState<string>(product?.categoryId ? String(product.categoryId) : "");
  const [brandId, setBrandId] = useState<string>(product?.brandId ? String(product.brandId) : "");
  const [gender, setGender] = useState<Gender>(product?.gender ?? "unisex");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [comparePrice, setComparePrice] = useState(
    product?.comparePrice != null ? String(product.comparePrice) : ""
  );
  const [stock, setStock] = useState(product ? String(product.stock) : "0");
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [specs, setSpecs] = useState<SpecRow[]>(product?.specs ?? []);
  const [variants, setVariants] = useState<VariantRow[]>(product?.variants ?? []);
  const [colorIds, setColorIds] = useState<number[]>(product?.colorIds ?? []);
  const [tagsText, setTagsText] = useState((product?.tags ?? []).join(", "));
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? "");
  const [description, setDescription] = useState(product?.description ?? "");

  const categoryOptions = useMemo(
    () =>
      [...refs.categories]
        .sort((a, b) => (a.parentName ?? "").localeCompare(b.parentName ?? "") || a.name.localeCompare(b.name))
        .map((c) => ({
          value: String(c.id),
          label: c.parentName ? `${c.parentName} — ${c.name}` : c.name,
        })),
    [refs.categories]
  );

  function toggleColor(id: number, on: boolean) {
    setColorIds((prev) => (on ? [...prev, id] : prev.filter((c) => c !== id)));
  }

  function updateVariant(index: number, patch: Partial<VariantRow>) {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }

  function submit() {
    setError(null);
    const payload: ProductPayload = {
      id: product?.id,
      name: name.trim(),
      slug: slug.trim(),
      sku: sku.trim(),
      description,
      categoryId: categoryId ? Number(categoryId) : null,
      brandId: brandId ? Number(brandId) : null,
      gender,
      price: Number(price),
      comparePrice: comparePrice.trim() ? Number(comparePrice) : null,
      stock: Number(stock || 0),
      images,
      specs: specs.filter((s) => s.label.trim() || s.value.trim()),
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      colorIds,
      variants: variants.map((v) => ({
        ...v,
        name: v.name.trim(),
        price: v.price ?? null,
        stock: Number(v.stock || 0),
      })),
      isActive,
      isFeatured,
      isBestSeller,
      seoTitle,
      seoDescription,
    };
    startTransition(async () => {
      const res =
        mode === "create" ? await createProduct(payload) : await updateProduct(payload);
      if (res?.error) setError(res.error);
    });
  }

  const saveDisabled = pending;

  return (
    <div className="space-y-6 pb-24">
      {error ? (
        <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Basics">
            <FormGrid>
              <FormRow label="Product name" required>
                <input
                  className={inputCls}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugLocked) setSlug(slugify(e.target.value));
                  }}
                  required
                  maxLength={255}
                />
              </FormRow>
              <FormRow label="SKU" required hint="Stock keeping unit — must be unique.">
                <input className={inputCls} value={sku} onChange={(e) => setSku(e.target.value)} required maxLength={60} />
              </FormRow>
              <FormRow label="URL slug" required hint="Auto-generated from the name; editable.">
                <input
                  className={inputCls}
                  value={slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setSlug(e.target.value);
                  }}
                  required
                />
              </FormRow>
              <FormRow label="Category">
                <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">— None —</option>
                  {categoryOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </FormRow>
              <FormRow label="Brand">
                <select className={inputCls} value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                  <option value="">— None —</option>
                  {refs.brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </FormRow>
              <FormRow label="Audience">
                <select className={inputCls} value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </option>
                  ))}
                </select>
              </FormRow>
            </FormGrid>
          </Card>

          <Card title="Images" bodyClassName="p-5">
            <ImageUploader
              value={images}
              onChange={setImages}
              label="Product images"
              hint="First image is the primary product photo (4:5 works best). Drag or use arrows to reorder."
            />
          </Card>

          <Card title="Variants" bodyClassName="p-5">
            {variants.length === 0 ? (
              <p className="mb-3 text-sm text-muted">
                No variants — the product is sold as a single item using the fields above.
              </p>
            ) : null}
            <ul className="space-y-3">
              {variants.map((v, i) => (
                <li key={i} className="border border-line bg-cream/40 p-3">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <FormRow label="Name">
                      <input
                        className={inputCls}
                        value={v.name}
                        onChange={(e) => updateVariant(i, { name: e.target.value })}
                        placeholder="e.g. Tan / Medium"
                        aria-label={`Variant ${i + 1} name`}
                      />
                    </FormRow>
                    <FormRow label="Color">
                      <select
                        className={inputCls}
                        value={v.colorId ? String(v.colorId) : ""}
                        onChange={(e) => updateVariant(i, { colorId: e.target.value ? Number(e.target.value) : null })}
                        aria-label={`Variant ${i + 1} color`}
                      >
                        <option value="">— None —</option>
                        {refs.colors.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </FormRow>
                    <FormRow label="Size">
                      <input
                        className={inputCls}
                        value={v.size ?? ""}
                        onChange={(e) => updateVariant(i, { size: e.target.value })}
                        placeholder="e.g. One size"
                        aria-label={`Variant ${i + 1} size`}
                      />
                    </FormRow>
                    <FormRow label="SKU">
                      <input
                        className={inputCls}
                        value={v.sku ?? ""}
                        onChange={(e) => updateVariant(i, { sku: e.target.value })}
                        aria-label={`Variant ${i + 1} SKU`}
                      />
                    </FormRow>
                    <FormRow label="Price override" hint="Blank = product price">
                      <input
                        className={inputCls}
                        type="number"
                        min={0}
                        value={v.price ?? ""}
                        onChange={(e) => updateVariant(i, { price: e.target.value ? Number(e.target.value) : null })}
                        aria-label={`Variant ${i + 1} price override`}
                      />
                    </FormRow>
                    <FormRow label="Stock">
                      <input
                        className={inputCls}
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) => updateVariant(i, { stock: Number(e.target.value || 0) })}
                        aria-label={`Variant ${i + 1} stock`}
                      />
                    </FormRow>
                    <FormRow label="Image">
                      <select
                        className={inputCls}
                        value={v.image ?? ""}
                        onChange={(e) => updateVariant(i, { image: e.target.value || null })}
                        aria-label={`Variant ${i + 1} image`}
                      >
                        <option value="">— None —</option>
                        {images.map((img, j) => (
                          <option key={j} value={img}>
                            Image {j + 1}
                            {j === 0 ? " (primary)" : ""}
                          </option>
                        ))}
                      </select>
                    </FormRow>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, j) => j !== i))}
                        aria-label={`Remove variant ${i + 1}`}
                        className="inline-flex items-center gap-1.5 border border-line bg-white px-3 py-2.5 text-xs text-muted transition-colors hover:border-red-600 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  { name: "", colorId: null, size: "", sku: "", price: null, stock: 0, image: null },
                ])
              }
              className="mt-3 inline-flex items-center gap-1.5 border border-ink px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Add variant
            </button>
          </Card>

          <Card title="Specifications" bodyClassName="p-5">
            <ul className="space-y-3">
              {specs.map((s, i) => (
                <li key={i} className="grid grid-cols-[1fr_1fr_auto] gap-3">
                  <input
                    className={inputCls}
                    value={s.label}
                    onChange={(e) =>
                      setSpecs((prev) => prev.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)))
                    }
                    placeholder="Label (e.g. Material)"
                    aria-label={`Specification ${i + 1} label`}
                  />
                  <input
                    className={inputCls}
                    value={s.value}
                    onChange={(e) =>
                      setSpecs((prev) => prev.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))
                    }
                    placeholder="Value (e.g. Genuine leather)"
                    aria-label={`Specification ${i + 1} value`}
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={`Remove specification ${i + 1}`}
                    className="flex items-center justify-center border border-line px-3 text-muted transition-colors hover:border-red-600 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setSpecs((prev) => [...prev, { label: "", value: "" }])}
              className="mt-3 inline-flex items-center gap-1.5 border border-ink px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Add specification
            </button>
          </Card>

          <Card title="Description">
            <textarea
              className={`${inputCls} min-h-40 resize-y`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full product description shown on the product page…"
              aria-label="Product description"
            />
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card title="Pricing & stock">
            <div className="space-y-4">
              <FormRow label="Price (৳)" required hint="Whole taka, no decimals.">
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </FormRow>
              <FormRow label="Compare price (৳)" hint="Shown struck-through when higher than price.">
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                />
              </FormRow>
              <FormRow label="Stock" required>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </FormRow>
              <FormRow label="Tags" hint="Comma-separated, used in search.">
                <input
                  className={inputCls}
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="leather, office, gift"
                />
              </FormRow>
            </div>
          </Card>

          <Card title="Visibility">
            <ul className="space-y-3">
              {(
                [
                  ["Active", isActive, setIsActive, "Visible on the storefront"],
                  ["Featured", isFeatured, setIsFeatured, "Shown in featured collections"],
                  ["Best seller", isBestSeller, setIsBestSeller, "Shown in best-seller rails"],
                ] as const
              ).map(([label, value, setter, hint]) => (
                <li key={label} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-ink">{label}</p>
                    <p className="text-xs text-muted">{hint}</p>
                  </div>
                  <Toggle checked={value} onChange={setter} label={label} />
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Colors">
            {refs.colors.length === 0 ? (
              <p className="text-sm text-muted">No colors defined yet.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-2">
                {refs.colors.map((c) => {
                  const on = colorIds.includes(c.id);
                  return (
                    <li key={c.id}>
                      <label
                        className={`flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-sm transition-colors ${
                          on ? "border-emerald-900 bg-emerald-50" : "border-line bg-white hover:border-muted"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) => toggleColor(c.id, e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#0b3c2e]"
                        />
                        <span
                          aria-hidden
                          className="h-4 w-4 border border-line"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="truncate text-ink">{c.name}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="SEO">
            <div className="space-y-4">
              <FormRow label="SEO title">
                <input className={inputCls} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={255} />
              </FormRow>
              <FormRow label="SEO description">
                <textarea
                  className={`${inputCls} min-h-24 resize-y`}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                />
              </FormRow>
            </div>
          </Card>
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-end gap-3 border-t border-line bg-white/95 px-6 py-3 backdrop-blur lg:pl-[17.5rem] print:hidden">
        <Link
          href="/admin/products"
          className="px-4 py-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
        >
          Cancel
        </Link>
        <button
          type="button"
          onClick={submit}
          disabled={saveDisabled}
          className="inline-flex items-center gap-2 bg-emerald-900 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
          {pending ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
