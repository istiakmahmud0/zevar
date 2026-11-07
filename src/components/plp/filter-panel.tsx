"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  EMPTY_PLP_FILTERS,
  GENDER_OPTIONS,
  PRICE_CHIPS,
  plpFiltersEqual,
  plpPriceChipActive,
  type CategoryLite,
  type ColorLite,
  type PlpFilterState,
} from "./filters";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const AVAILABILITY_OPTIONS = [
  { value: null, label: "All" },
  { value: "in", label: "In stock" },
  { value: "out", label: "Out of stock" },
] as const;

const categoryLinkClasses = "block text-sm text-ink transition-colors hover:text-emerald-900";

export interface FilterPanelProps {
  open: boolean;
  onClose: () => void;
  /** currently applied filter state (from URL) */
  applied: PlpFilterState;
  /** total for the currently applied filters */
  total: number;
  categoryTree: CategoryLite[];
  activeCategorySlug?: string;
  colors: ColorLite[];
  priceBounds: { min: number; max: number };
  /** apply a new filter state (page resets to 1) */
  onApply: (next: PlpFilterState) => void;
  onClearAll: () => void;
  /** href for switching the listing to a category */
  categoryHref: (slug: string) => string;
  /** filter trigger button — focus returns here on close */
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Left slide-over filter panel (full-screen on mobile). Facets are edited in a
 * local draft and applied via "View results"; the category section navigates
 * between category listings.
 */
export function FilterPanel({
  open,
  onClose,
  applied,
  total,
  categoryTree,
  activeCategorySlug,
  colors,
  priceBounds,
  onApply,
  onClearAll,
  categoryHref,
  triggerRef,
}: FilterPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<PlpFilterState>(applied);
  const wasOpen = useRef(false);

  // sync draft from the applied URL state each time the panel opens
  useEffect(() => {
    if (open && !wasOpen.current) setDraft(applied);
    wasOpen.current = open;
  }, [open, applied]);

  // mount/unmount + translate animation phases
  const [rendered, setRendered] = useState(open);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) {
      setRendered(true);
      const raf = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(raf);
    }
    setShown(false);
    const t = setTimeout(() => setRendered(false), 300);
    return () => clearTimeout(t);
  }, [open]);

  // focus panel, ESC to close, Tab trap, body scroll lock, focus restore
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    panel?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef?.current?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!rendered) return null;

  const dirty = !plpFiltersEqual(draft, applied);
  const activeTop = categoryTree.find(
    (t) => t.slug === activeCategorySlug || t.children.some((c) => c.slug === activeCategorySlug)
  );

  function applyDraft() {
    onApply(draft);
    onClose();
  }

  function clearAll() {
    setDraft({ ...EMPTY_PLP_FILTERS, sort: draft.sort });
    onClearAll();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
      <button
        type="button"
        aria-label="Close filters"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-ink/50 transition-opacity duration-300",
          shown ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 left-0 flex w-full max-w-sm flex-col bg-white shadow-[0_24px_80px_rgba(20,20,20,0.18)] outline-none transition-transform duration-300 ease-out",
          shown ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-serif text-xl font-medium text-ink">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-9 w-9 items-center justify-center text-ink transition-colors hover:text-emerald-900"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Sections */}
        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6">
          {/* Category */}
          <nav aria-label="Filter by category">
            <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">Category</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href={categoryHref("all")}
                  onClick={onClose}
                  aria-current={activeCategorySlug ? undefined : "true"}
                  className={cn(
                    categoryLinkClasses,
                    !activeCategorySlug && "font-medium text-emerald-900"
                  )}
                >
                  All Products
                </Link>
              </li>
              {categoryTree.map((top) => {
                const isTopActive = top.slug === activeCategorySlug;
                const expanded =
                  isTopActive || top.children.some((c) => c.slug === activeCategorySlug);
                return (
                  <li key={top.id}>
                    <Link
                      href={categoryHref(top.slug)}
                      onClick={onClose}
                      aria-current={isTopActive ? "true" : undefined}
                      className={cn(categoryLinkClasses, isTopActive && "font-medium text-emerald-900")}
                    >
                      {top.name}
                    </Link>
                    {expanded && top.children.length > 0 && (
                      <ul className="mt-2 ml-4 space-y-2 border-l border-line pl-3">
                        {top.children.map((child) => (
                          <li key={child.id}>
                            <Link
                              href={categoryHref(child.slug)}
                              onClick={onClose}
                              aria-current={child.slug === activeCategorySlug ? "true" : undefined}
                              className={cn(
                                categoryLinkClasses,
                                "text-sm",
                                child.slug === activeCategorySlug && "font-medium text-emerald-900"
                              )}
                            >
                              {child.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Price */}
          <section aria-label="Filter by price">
            <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">Price</h3>
            <div className="flex items-center gap-2">
              <label className="flex-1 text-xs text-muted">
                Min (৳)
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder={String(priceBounds.min)}
                  value={draft.minPrice ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      minPrice:
                        e.target.value === "" ? null : Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="mt-1 w-full border border-line px-3 py-2 text-sm text-ink focus:border-emerald-900 focus:outline-none"
                />
              </label>
              <span className="mt-5 text-muted" aria-hidden>
                –
              </span>
              <label className="flex-1 text-xs text-muted">
                Max (৳)
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder={String(priceBounds.max)}
                  value={draft.maxPrice ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      maxPrice:
                        e.target.value === "" ? null : Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="mt-1 w-full border border-line px-3 py-2 text-sm text-ink focus:border-emerald-900 focus:outline-none"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRICE_CHIPS.map((chip) => {
                const activeChip = plpPriceChipActive(chip, draft);
                return (
                  <button
                    key={chip.label}
                    type="button"
                    aria-pressed={activeChip}
                    onClick={() =>
                      setDraft((d) => ({ ...d, minPrice: chip.min, maxPrice: chip.max }))
                    }
                    className={cn(
                      "border px-3 py-1.5 text-xs transition-colors",
                      activeChip
                        ? "border-ink bg-ink text-white"
                        : "border-line text-ink hover:border-ink"
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Color */}
          <section aria-label="Filter by color">
            <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">Color</h3>
            <div className="grid grid-cols-3 gap-2">
              {colors.map((color) => {
                const selected = draft.colors.includes(color.slug);
                return (
                  <button
                    key={color.slug}
                    type="button"
                    aria-pressed={selected}
                    title={color.name}
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        colors: selected
                          ? d.colors.filter((s) => s !== color.slug)
                          : [...d.colors, color.slug],
                      }))
                    }
                    className={cn(
                      "flex flex-col items-center gap-1.5 border p-2 transition-colors",
                      selected ? "border-gold-500 bg-cream" : "border-transparent hover:border-line"
                    )}
                  >
                    <span
                      className="h-7 w-7 rounded-full border border-line"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden
                    />
                    <span className="text-center text-[10px] leading-tight text-muted">
                      {color.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Gender */}
          <section aria-label="Filter by gender">
            <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">Gender</h3>
            <div className="space-y-2.5">
              {GENDER_OPTIONS.map((option) => {
                const checked = draft.genders.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDraft((d) => ({
                          ...d,
                          genders: checked
                            ? d.genders.filter((g) => g !== option.value)
                            : [...d.genders, option.value],
                        }))
                      }
                      className="h-4 w-4 accent-emerald-900"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          </section>

          {/* Availability */}
          <section aria-label="Filter by availability">
            <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">Availability</h3>
            <div className="space-y-2.5">
              {AVAILABILITY_OPTIONS.map((option) => (
                <label
                  key={option.label}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
                >
                  <input
                    type="radio"
                    name="plp-availability"
                    checked={draft.availability === option.value}
                    onChange={() => setDraft((d) => ({ ...d, availability: option.value }))}
                    className="h-4 w-4 accent-emerald-900"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-line p-4">
          <Button variant="ghost" onClick={clearAll} className="px-2">
            Clear all
          </Button>
          <Button onClick={applyDraft} className="flex-1">
            {dirty ? "View results" : `View ${total} results`}
          </Button>
        </div>
      </div>
    </div>
  );
}
