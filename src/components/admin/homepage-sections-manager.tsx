"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteHomepageSection,
  moveHomepageSection,
  saveHomepageSection,
  toggleHomepageSection,
} from "@/lib/actions/admin/content";
import {
  GENDERS,
  HOMEPAGE_SECTION_TYPES,
  NOTICE_ICONS,
  type Gender,
  type HomepageSectionType,
  type NoticeRow,
  type PromoBannerRow,
  type SectionPayload,
  type TabSource,
} from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { FormGrid, FormRow, StatusBadge } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

const TYPE_LABELS: Record<HomepageSectionType, string> = {
  hero: "Hero slideshow",
  notice: "Notice strip",
  featured_collections: "Featured collections",
  shop_by_category: "Shop by category",
  tabbed_products: "Tabbed product carousel",
  product_grid: "Product grid",
  promo_banner: "Promo banners",
  brands: "Brand strip",
  trust_badges: "Trust badges",
  newsletter: "Newsletter",
  showroom: "Showroom",
};

export interface SectionRow {
  id: number;
  type: HomepageSectionType;
  title: string | null;
  subtitle: string | null;
  config: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
}

export function HomepageSectionsManager({ sections }: { sections: SectionRow[] }) {
  const [editing, setEditing] = useState<SectionPayload | null>(null);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [, startMove] = useTransition();

  function openCreate() {
    setCreating(true);
    setEditing({
      type: "tabbed_products",
      title: "",
      subtitle: "",
      config: {},
      sortOrder: sections.length,
      isActive: true,
    });
    setOpen(true);
  }

  function openEdit(row: SectionRow) {
    setCreating(false);
    setEditing({
      id: row.id,
      type: row.type,
      title: row.title ?? "",
      subtitle: row.subtitle ?? "",
      config: row.config ?? {},
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    });
    setOpen(true);
  }

  function move(id: number, dir: "up" | "down") {
    startMove(async () => {
      const res = await moveHomepageSection(id, dir);
      if (res?.error) toast.error(res.error);
    });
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
          Add section
        </button>
      </div>

      <ul className="divide-y divide-line border border-line bg-white">
        {sections.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">
            No homepage sections yet — the homepage is empty until you add some.
          </li>
        ) : null}
        {sections.map((row, i) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60">
            <span className="w-6 text-center text-xs text-muted">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{row.title || TYPE_LABELS[row.type]}</p>
              <p className="truncate text-xs text-muted">
                {TYPE_LABELS[row.type]}
                {row.subtitle ? ` — ${row.subtitle}` : ""}
              </p>
            </div>
            <StatusBadge tone={row.isActive ? "active" : "inactive"} />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(row.id, "up")}
                disabled={i === 0}
                aria-label={`Move ${row.title || TYPE_LABELS[row.type]} up`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(row.id, "down")}
                disabled={i === sections.length - 1}
                aria-label={`Move ${row.title || TYPE_LABELS[row.type]} down`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
            <RowToggle
              id={row.id}
              value={row.isActive}
              action={toggleHomepageSection}
              label={`${row.isActive ? "Hide" : "Show"} ${row.title || TYPE_LABELS[row.type]}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={`Edit ${row.title || TYPE_LABELS[row.type]}`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <ConfirmButton
                id={row.id}
                action={deleteHomepageSection}
                confirm={`Remove the “${row.title || TYPE_LABELS[row.type]}” section from the homepage?`}
                ariaLabel={`Delete section ${row.title || TYPE_LABELS[row.type]}`}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <SectionModal
        open={open}
        onClose={() => setOpen(false)}
        payload={editing}
        creating={creating}
        sectionCount={sections.length}
      />
    </div>
  );
}

/* ------------------------------ modal ------------------------------ */

function SectionModal({
  open,
  onClose,
  payload,
  creating,
  sectionCount,
}: {
  open: boolean;
  onClose: () => void;
  payload: SectionPayload | null;
  creating: boolean;
  sectionCount: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [type, setType] = useState<HomepageSectionType>("tabbed_products");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  // type-specific config state
  const [tabs, setTabs] = useState<TabSource[]>([]);
  const [tabbedLimit, setTabbedLimit] = useState("");
  const [tabbedViewAll, setTabbedViewAll] = useState("");
  const [banners, setBanners] = useState<PromoBannerRow[]>([]);
  const [noticeItems, setNoticeItems] = useState<NoticeRow[]>([]);
  const [shopLayout, setShopLayout] = useState("grid");
  const [gridSource, setGridSource] = useState<{ type: string; slug: string; gender: string; limit: string }>({
    type: "bestseller",
    slug: "",
    gender: "",
    limit: "8",
  });
  const [simpleLimit, setSimpleLimit] = useState("8");
  const [showroom, setShowroom] = useState({ image: [] as string[], ctaLabel: "Visit us", ctaUrl: "/pages/showroom" });

  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);
  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setType(payload.type);
    setTitle(payload.title ?? "");
    setSubtitle(payload.subtitle ?? "");
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    const cfg = payload.config ?? {};

    // Canonical nested tabs; tolerate legacy flat {sourceType, sourceSlug} rows.
    const TAB_TYPES = ["category", "collection", "bestseller", "new"] as const;
    const rawTabs = Array.isArray(cfg.tabs) ? (cfg.tabs as Record<string, unknown>[]) : [];
    const configLimit = typeof cfg.limit === "number" && cfg.limit > 0 ? cfg.limit : null;
    setTabs(
      rawTabs.map((t) => {
        const source = (t.source ?? {}) as Record<string, unknown>;
        const rawType = String(source.type ?? t.sourceType ?? "category");
        const sourceType = (TAB_TYPES as readonly string[]).includes(rawType)
          ? (rawType as TabSource["source"]["type"])
          : "category";
        const sourceSlug = String(source.slug ?? t.sourceSlug ?? "");
        const rawGender = String(t.gender ?? "");
        const gender = (GENDERS as readonly string[]).includes(rawGender)
          ? (rawGender as TabSource["gender"])
          : "";
        const rawLimit = t.limit ?? source.limit;
        const tabLimit = typeof rawLimit === "number" && rawLimit > 0 ? rawLimit : (configLimit ?? 12);
        return { label: String(t.label ?? ""), source: { type: sourceType, slug: sourceSlug }, gender, limit: tabLimit };
      })
    );
    setTabbedLimit(configLimit ? String(configLimit) : "");
    setTabbedViewAll(typeof cfg.viewAllHref === "string" ? cfg.viewAllHref : "");

    setBanners(Array.isArray(cfg.banners) ? (cfg.banners as PromoBannerRow[]) : []);
    setNoticeItems(Array.isArray(cfg.items) ? (cfg.items as NoticeRow[]) : []);
    setShopLayout(typeof cfg.layout === "string" ? cfg.layout : "grid");
    const src = (cfg.source ?? {}) as Record<string, unknown>;
    setGridSource({
      type: typeof src.type === "string" ? src.type : "bestseller",
      slug: typeof src.slug === "string" ? src.slug : "",
      gender: typeof cfg.gender === "string" ? cfg.gender : "",
      limit: String(cfg.limit ?? 8),
    });
    setSimpleLimit(String(cfg.limit ?? 8));
    setShowroom({
      image: typeof cfg.image === "string" && cfg.image ? [cfg.image] : [],
      ctaLabel: typeof cfg.ctaLabel === "string" ? cfg.ctaLabel : "Visit us",
      ctaUrl: typeof cfg.ctaUrl === "string" ? cfg.ctaUrl : "/pages/showroom",
    });
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function buildConfig(): Record<string, unknown> {
    switch (type) {
      case "tabbed_products": {
        const nestedTabs = tabs.map((t) => ({
          label: t.label,
          source: {
            type: t.source.type,
            ...(t.source.slug ? { slug: t.source.slug } : {}),
            // the renderer reads per-tab overrides from source.limit
            limit: t.limit,
          },
          ...(t.gender ? { gender: t.gender } : {}),
          // tab-level mirror of source.limit for forward compatibility
          limit: t.limit,
        }));
        const parsedLimit = Number(tabbedLimit);
        return {
          tabs: nestedTabs,
          ...(Number.isFinite(parsedLimit) && parsedLimit > 0 ? { limit: parsedLimit } : {}),
          ...(tabbedViewAll.trim() ? { viewAllHref: tabbedViewAll.trim() } : {}),
        };
      }
      case "promo_banner":
        return { banners };
      case "notice":
        return { items: noticeItems };
      case "shop_by_category":
        return { layout: shopLayout };
      case "product_grid":
        return {
          source: { type: gridSource.type, slug: gridSource.slug },
          gender: gridSource.gender || undefined,
          limit: Number(gridSource.limit || 8),
        };
      case "featured_collections":
      case "brands":
        return { limit: Number(simpleLimit || 8) };
      case "showroom":
        return {
          image: showroom.image[0] ?? null,
          ctaLabel: showroom.ctaLabel,
          ctaUrl: showroom.ctaUrl,
        };
      default:
        return {};
    }
  }

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveHomepageSection({
        ...payload,
        type,
        title,
        subtitle,
        config: buildConfig(),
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

  const defaultSort = creating ? String(sectionCount) : "0";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={creating ? "Add homepage section" : `Edit ${TYPE_LABELS[type]}`}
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
        <FormRow label="Section type" required hint={creating ? undefined : "Type cannot be changed after creation."}>
          <select
            className={inputCls}
            value={type}
            disabled={!creating}
            onChange={(e) => setType(e.target.value as HomepageSectionType)}
          >
            {HOMEPAGE_SECTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </FormRow>
        <FormRow label="Sort order" hint={creating ? `Homepage position (${sectionCount} = last)` : undefined}>
          <input
            className={inputCls}
            type="number"
            value={sortOrder || defaultSort}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </FormRow>
        <FormRow label="Title">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Section heading" />
        </FormRow>
        <FormRow label="Subtitle">
          <input
            className={inputCls}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Small text under the heading"
          />
        </FormRow>
      </FormGrid>

      <div className="mt-5 border-t border-line pt-4">
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          {TYPE_LABELS[type]} settings
        </h3>

        {type === "hero" ? (
          <p className="text-sm text-muted">Hero slides (images, headings, CTAs) are managed in “Hero slides”.</p>
        ) : null}

        {type === "trust_badges" ? (
          <p className="text-sm text-muted">Trust badge content is managed in Settings → Trust badges.</p>
        ) : null}

        {type === "newsletter" ? (
          <p className="text-sm text-muted">Use the title and subtitle above to headline the newsletter block.</p>
        ) : null}

        {type === "notice" ? <NoticeEditor items={noticeItems} setItems={setNoticeItems} /> : null}

        {type === "tabbed_products" ? (
          <div className="space-y-4">
            <TabsEditor tabs={tabs} setTabs={setTabs} />
            <FormGrid>
              <FormRow
                label="Products per tab (default)"
                hint="Applies to every tab unless a tab sets its own limit."
              >
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={24}
                  value={tabbedLimit}
                  onChange={(e) => setTabbedLimit(e.target.value)}
                  placeholder="12"
                />
              </FormRow>
              <FormRow label="“View all” link" hint="Section-level CTA, defaults to /collections/all.">
                <input
                  className={inputCls}
                  value={tabbedViewAll}
                  onChange={(e) => setTabbedViewAll(e.target.value)}
                  placeholder="/collections/new"
                />
              </FormRow>
            </FormGrid>
          </div>
        ) : null}

        {type === "promo_banner" ? <BannersEditor banners={banners} setBanners={setBanners} /> : null}

        {type === "shop_by_category" ? (
          <FormRow label="Layout">
            <select className={inputCls} value={shopLayout} onChange={(e) => setShopLayout(e.target.value)}>
              <option value="grid">Grid — uniform tiles</option>
              <option value="rows">Rows — large editorial rows</option>
            </select>
          </FormRow>
        ) : null}

        {type === "product_grid" ? (
          <FormGrid>
            <FormRow label="Source type">
              <select
                className={inputCls}
                value={gridSource.type}
                onChange={(e) => setGridSource((s) => ({ ...s, type: e.target.value }))}
              >
                <option value="bestseller">Best sellers</option>
                <option value="new">New arrivals</option>
                <option value="category">Category</option>
                <option value="collection">Collection</option>
              </select>
            </FormRow>
            <FormRow
              label="Source slug"
              hint={gridSource.type === "category" || gridSource.type === "collection" ? "Required for this source." : "Not needed."}
            >
              <input
                className={inputCls}
                value={gridSource.slug}
                disabled={gridSource.type !== "category" && gridSource.type !== "collection"}
                onChange={(e) => setGridSource((s) => ({ ...s, slug: e.target.value }))}
                placeholder="e.g. bags"
              />
            </FormRow>
            <FormRow label="Audience filter (optional)">
              <select
                className={inputCls}
                value={gridSource.gender}
                onChange={(e) => setGridSource((s) => ({ ...s, gender: e.target.value }))}
              >
                <option value="">All</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Max products">
              <input
                className={inputCls}
                type="number"
                min={1}
                max={24}
                value={gridSource.limit}
                onChange={(e) => setGridSource((s) => ({ ...s, limit: e.target.value }))}
              />
            </FormRow>
          </FormGrid>
        ) : null}

        {type === "featured_collections" || type === "brands" ? (
          <FormRow label="Max items" hint={type === "brands" ? "Maximum brand logos to render." : "Maximum collection cards to render."}>
            <input
              className={inputCls}
              type="number"
              min={1}
              max={24}
              value={simpleLimit}
              onChange={(e) => setSimpleLimit(e.target.value)}
            />
          </FormRow>
        ) : null}

        {type === "showroom" ? (
          <div className="space-y-4">
            <ImageUploader
              value={showroom.image}
              onChange={(image) => setShowroom((s) => ({ ...s, image }))}
              label="Showroom image"
              max={1}
              aspect="aspect-[4/3]"
            />
            <FormGrid>
              <FormRow label="CTA label">
                <input
                  className={inputCls}
                  value={showroom.ctaLabel}
                  onChange={(e) => setShowroom((s) => ({ ...s, ctaLabel: e.target.value }))}
                />
              </FormRow>
              <FormRow label="CTA link">
                <input
                  className={inputCls}
                  value={showroom.ctaUrl}
                  onChange={(e) => setShowroom((s) => ({ ...s, ctaUrl: e.target.value }))}
                />
              </FormRow>
            </FormGrid>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Visible on homepage</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Section visible" />
      </div>
    </Modal>
  );
}

/* --------------------------- sub-editors --------------------------- */

function NoticeEditor({
  items,
  setItems,
}: {
  items: NoticeRow[];
  setItems: (next: NoticeRow[]) => void;
}) {
  return (
    <div>
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={i} className="grid gap-3 border border-line bg-cream/40 p-3 sm:grid-cols-[10rem_1fr_1fr_auto]">
            <FormRow label="Icon">
              <select
                className={inputCls}
                value={item.icon}
                onChange={(e) =>
                  setItems(items.map((r, j) => (j === i ? { ...r, icon: e.target.value as NoticeRow["icon"] } : r)))
                }
                aria-label={`Notice ${i + 1} icon`}
              >
                {NOTICE_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Title">
              <input
                className={inputCls}
                value={item.title}
                onChange={(e) => setItems(items.map((r, j) => (j === i ? { ...r, title: e.target.value } : r)))}
                aria-label={`Notice ${i + 1} title`}
              />
            </FormRow>
            <FormRow label="Subtitle">
              <input
                className={inputCls}
                value={item.subtitle}
                onChange={(e) => setItems(items.map((r, j) => (j === i ? { ...r, subtitle: e.target.value } : r)))}
                aria-label={`Notice ${i + 1} subtitle`}
              />
            </FormRow>
            <div className="flex items-end pb-0.5">
              <button
                type="button"
                onClick={() => setItems(items.filter((_, j) => j !== i))}
                aria-label={`Remove notice ${i + 1}`}
                className="flex h-10 w-10 items-center justify-center border border-line bg-white text-muted transition-colors hover:border-red-600 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setItems([...items, { icon: "truck", title: "", subtitle: "" }])}
        className="mt-3 inline-flex items-center gap-1.5 border border-ink px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
        Add notice item
      </button>
    </div>
  );
}

function TabsEditor({ tabs, setTabs }: { tabs: TabSource[]; setTabs: (next: TabSource[]) => void }) {
  function update(i: number, patch: Partial<TabSource>) {
    setTabs(tabs.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  }

  function updateSource(i: number, patch: Partial<TabSource["source"]>) {
    setTabs(tabs.map((t, j) => (j === i ? { ...t, source: { ...t.source, ...patch } } : t)));
  }

  return (
    <div>
      <ul className="space-y-3">
        {tabs.map((tab, i) => (
          <li key={i} className="grid gap-3 border border-line bg-cream/40 p-3 sm:grid-cols-2 lg:grid-cols-3">
            <FormRow label="Tab label">
              <input
                className={inputCls}
                value={tab.label}
                onChange={(e) => update(i, { label: e.target.value })}
                placeholder="e.g. New In"
                aria-label={`Tab ${i + 1} label`}
              />
            </FormRow>
            <FormRow label="Source">
              <select
                className={inputCls}
                value={tab.source.type}
                onChange={(e) => updateSource(i, { type: e.target.value as TabSource["source"]["type"] })}
                aria-label={`Tab ${i + 1} source type`}
              >
                <option value="category">Category</option>
                <option value="collection">Collection</option>
                <option value="bestseller">Best sellers</option>
                <option value="new">New arrivals</option>
              </select>
            </FormRow>
            <FormRow
              label="Source slug"
              hint={tab.source.type === "category" || tab.source.type === "collection" ? "Required." : "Not needed."}
            >
              <input
                className={inputCls}
                value={tab.source.slug}
                disabled={tab.source.type === "bestseller" || tab.source.type === "new"}
                onChange={(e) => updateSource(i, { slug: e.target.value })}
                placeholder="e.g. watches"
                aria-label={`Tab ${i + 1} source slug`}
              />
            </FormRow>
            <FormRow label="Audience (optional)">
              <select
                className={inputCls}
                value={tab.gender}
                onChange={(e) => update(i, { gender: e.target.value as Gender | "" })}
                aria-label={`Tab ${i + 1} audience`}
              >
                <option value="">All</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Max products" hint="Overrides the section default for this tab.">
              <input
                className={inputCls}
                type="number"
                min={1}
                max={24}
                value={tab.limit}
                onChange={(e) => update(i, { limit: Number(e.target.value || 8) })}
                aria-label={`Tab ${i + 1} limit`}
              />
            </FormRow>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setTabs(tabs.filter((_, j) => j !== i))}
                aria-label={`Remove tab ${i + 1}`}
                className="inline-flex items-center gap-1.5 border border-line bg-white px-3 py-2 text-xs text-muted transition-colors hover:border-red-600 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Remove tab
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() =>
          setTabs([
            ...tabs,
            { label: "", source: { type: "category", slug: "" }, gender: "", limit: 12 },
          ])
        }
        className="mt-3 inline-flex items-center gap-1.5 border border-ink px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
        Add tab
      </button>
    </div>
  );
}

function BannersEditor({
  banners,
  setBanners,
}: {
  banners: PromoBannerRow[];
  setBanners: (next: PromoBannerRow[]) => void;
}) {
  function updateImage(i: number, urls: string[]) {
    setBanners(banners.map((b, j) => (j === i ? { ...b, image: urls[0] ?? "" } : b)));
  }

  return (
    <div>
      <ul className="space-y-4">
        {banners.map((banner, i) => (
          <li key={i} className="border border-line bg-cream/40 p-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <FormRow label="Title">
                <input
                  className={inputCls}
                  value={banner.title}
                  onChange={(e) =>
                    setBanners(banners.map((b, j) => (j === i ? { ...b, title: e.target.value } : b)))
                  }
                  aria-label={`Banner ${i + 1} title`}
                />
              </FormRow>
              <FormRow label="CTA label">
                <input
                  className={inputCls}
                  value={banner.ctaLabel}
                  onChange={(e) =>
                    setBanners(banners.map((b, j) => (j === i ? { ...b, ctaLabel: e.target.value } : b)))
                  }
                  aria-label={`Banner ${i + 1} CTA label`}
                />
              </FormRow>
              <FormRow label="CTA link">
                <input
                  className={inputCls}
                  value={banner.ctaUrl}
                  onChange={(e) =>
                    setBanners(banners.map((b, j) => (j === i ? { ...b, ctaUrl: e.target.value } : b)))
                  }
                  aria-label={`Banner ${i + 1} CTA link`}
                />
              </FormRow>
            </div>
            <div className="mt-3 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <ImageUploader
                  value={banner.image ? [banner.image] : []}
                  onChange={(urls) => updateImage(i, urls)}
                  label={`Banner ${i + 1} image`}
                  max={1}
                  aspect="aspect-[4/3]"
                />
              </div>
              <button
                type="button"
                onClick={() => setBanners(banners.filter((_, j) => j !== i))}
                aria-label={`Remove banner ${i + 1}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-white text-muted transition-colors hover:border-red-600 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setBanners([...banners, { image: "", title: "", ctaLabel: "Shop Now", ctaUrl: "/collections/all" }])}
        className="mt-3 inline-flex items-center gap-1.5 border border-ink px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
        Add banner
      </button>
    </div>
  );
}
