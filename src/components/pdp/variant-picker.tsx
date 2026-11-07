"use client";

import { useMemo } from "react";
import type { Color, ProductVariant } from "@/lib/queries";
import { cn } from "@/lib/utils";

export interface VariantPickerProps {
  variants: ProductVariant[];
  /** colors attached to the product (id → name/hex for swatches) */
  colors: Color[];
  selectedId: number | null;
  onSelect: (variantId: number) => void;
}

type ColorKey = number | "none";

/**
 * Variant picker: color swatches (ring-gold-500 when selected) and/or size
 * chips. Variants with no stock are disabled. Falls back to name chips when
 * variants carry neither a color nor a size.
 */
export function VariantPicker({ variants, colors, selectedId, onSelect }: VariantPickerProps) {
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];

  const groups = useMemo(() => {
    const map = new Map<ColorKey, ProductVariant[]>();
    for (const v of variants) {
      const key: ColorKey = v.colorId ?? "none";
      const arr = map.get(key);
      if (arr) arr.push(v);
      else map.set(key, [v]);
    }
    return [...map.entries()];
  }, [variants]);

  const hasColors = groups.some(([key]) => key !== "none");
  const anySize = variants.some((v) => v.size);

  const activeColorKey: ColorKey = selected?.colorId ?? "none";
  const activeGroup = groups.find(([key]) => key === activeColorKey)?.[1] ?? variants;

  const sizePool = hasColors ? activeGroup : variants;
  const sizes = [...new Set(sizePool.map((v) => v.size).filter((s): s is string => Boolean(s)))];

  function selectFrom(pool: ProductVariant[], preferred?: (v: ProductVariant) => boolean) {
    const preferredMatch = preferred ? pool.find(preferred) : undefined;
    const firstInStock = pool.find((v) => v.stock > 0);
    const target = preferredMatch?.stock ? preferredMatch : (preferredMatch ?? firstInStock ?? pool[0]);
    if (target) onSelect(target.id);
  }

  function pickColor(key: ColorKey) {
    const pool = groups.find(([k]) => k === key)?.[1] ?? [];
    if (pool.length === 0) return;
    // keep the current size when the new color offers it
    selectFrom(pool, (v) => anySize && v.size != null && v.size === selected?.size);
  }

  function pickSize(size: string) {
    selectFrom(sizePool, (v) => v.size === size);
  }

  const colorLabel = (key: ColorKey, group: ProductVariant[]): string => {
    if (key === "none") return group[0]?.name ?? "Default";
    return colors.find((c) => c.id === key)?.name ?? group[0]?.name ?? "Color";
  };

  return (
    <div className="space-y-5">
      {/* Color swatches */}
      {hasColors && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Color: <span className="text-ink">{colorLabel(activeColorKey, activeGroup)}</span>
          </p>
          <div className="mt-2.5 flex flex-wrap gap-3" role="group" aria-label="Select color">
            {groups.map(([key, group]) => {
              const groupStock = group.reduce((n, v) => n + v.stock, 0);
              const disabled = groupStock <= 0;
              const isSelected = key === activeColorKey;
              const color = key === "none" ? null : colors.find((c) => c.id === key) ?? null;
              const label = colorLabel(key, group);
              return (
                <button
                  key={String(key)}
                  type="button"
                  onClick={() => !disabled && pickColor(key)}
                  disabled={disabled}
                  aria-pressed={isSelected}
                  aria-label={`${label}${disabled ? " (sold out)" : ""}`}
                  title={label}
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center rounded-full border border-line transition-all",
                    isSelected && "ring-2 ring-gold-500 ring-offset-2",
                    !isSelected && !disabled && "hover:border-ink",
                    disabled && "cursor-not-allowed opacity-40"
                  )}
                >
                  <span
                    className="h-6 w-6 rounded-full border border-line"
                    style={{ backgroundColor: color?.hex ?? "#e5e5e5" }}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size chips */}
      {anySize && sizes.length > 0 && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Size{selected?.size ? <span className="text-ink">: {selected.size}</span> : null}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Select size">
            {sizes.map((size) => {
              const variant = sizePool.find((v) => v.size === size);
              const disabled = !variant || variant.stock <= 0;
              const isSelected = selected?.size === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => !disabled && pickSize(size)}
                  disabled={disabled}
                  aria-pressed={isSelected}
                  className={cn(
                    "min-w-12 border px-3 py-2 text-xs uppercase tracking-[0.1em] transition-colors",
                    isSelected
                      ? "border-ink bg-ink text-white"
                      : "border-line text-ink hover:border-ink",
                    disabled && "cursor-not-allowed opacity-40"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Name chips fallback (variants without color/size dimensions) */}
      {!hasColors && !anySize && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">Option</p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Select option">
            {variants.map((variant) => {
              const disabled = variant.stock <= 0;
              const isSelected = variant.id === selected?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => !disabled && onSelect(variant.id)}
                  disabled={disabled}
                  aria-pressed={isSelected}
                  className={cn(
                    "border px-3 py-2 text-xs transition-colors",
                    isSelected
                      ? "border-ink bg-ink text-white"
                      : "border-line text-ink hover:border-ink",
                    disabled && "cursor-not-allowed opacity-40"
                  )}
                >
                  {variant.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
