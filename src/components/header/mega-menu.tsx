"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import type { MegaMenuData } from "@/lib/queries";
import { cn } from "@/lib/utils";

export type MegaMenuItem = MegaMenuData[number];

const HOVER_INTENT_MS = 120;

export interface MegaMenuProps {
  item: MegaMenuItem;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

/**
 * Nav item with hover-intent mega panel. The panel is positioned against
 * the sticky <header> (the item wrapper is static), so it spans the full
 * header width directly beneath it.
 */
export function MegaMenu({ item, isOpen, onOpen, onClose }: MegaMenuProps) {
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  };

  const openDelayed = () => {
    clearTimers();
    openTimer.current = setTimeout(onOpen, HOVER_INTENT_MS);
  };
  const closeDelayed = () => {
    clearTimers();
    closeTimer.current = setTimeout(onClose, HOVER_INTENT_MS);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && isOpen) {
      event.stopPropagation();
      clearTimers();
      onClose();
    }
  };

  const hasPanel = item.groups.length > 0 || item.promos.length > 0;

  if (!hasPanel) {
    return (
      <Link href={item.url} className="link-underline py-2 text-ink transition-colors hover:text-emerald-900">
        {item.title}
      </Link>
    );
  }

  const groupCols = Math.max(item.groups.length, 1);
  const gridTemplate = item.promos.length
    ? `repeat(${groupCols}, minmax(0, 1fr)) 360px`
    : `repeat(${groupCols}, minmax(0, 1fr))`;

  return (
    <div
      onMouseEnter={openDelayed}
      onMouseLeave={closeDelayed}
      onFocus={onOpen}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onClose();
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => (isOpen ? onClose() : onOpen())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex items-center gap-1.5 py-2 transition-colors",
          isOpen ? "text-emerald-900" : "text-ink hover:text-emerald-900"
        )}
      >
        {item.title}
        <ChevronDown
          className={cn("h-3.5 w-3.5 transition-transform duration-200", isOpen && "rotate-180")}
          aria-hidden
        />
      </button>

      {isOpen && (
        <div
          role="group"
          aria-label={`${item.title} menu`}
          className="absolute inset-x-0 top-full z-30 animate-fade-in border-b border-line bg-white shadow-[0_20px_40px_rgba(0,0,0,0.06)]"
        >
          <div className="container-x grid gap-10 py-10" style={{ gridTemplateColumns: gridTemplate }}>
            {item.groups.map((group) => (
              <div key={group.id}>
                <h3 className="mb-4 border-b border-line pb-3 text-xs font-medium uppercase tracking-[0.22em] text-ink">
                  {group.title}
                </h3>
                <ul className="space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.url}
                        className="flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-ink"
                      >
                        {link.colorHex && (
                          <span
                            aria-hidden
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-line"
                            style={{ backgroundColor: link.colorHex }}
                          />
                        )}
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {item.promos.length > 0 && (
              <div className="grid content-start gap-6">
                {item.promos.slice(0, 2).map((promo) => (
                  <Link
                    key={promo.id}
                    href={promo.url}
                    className="group/promo relative block aspect-[4/3] overflow-hidden bg-emerald-50"
                  >
                    <Image
                      src={promo.image}
                      alt={promo.title}
                      fill
                      sizes="360px"
                      className="object-cover transition-transform duration-700 group-hover/promo:scale-105"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
                    />
                    <span className="absolute inset-x-4 bottom-4">
                      <span className="block font-serif text-xl leading-snug text-white">
                        {promo.title}
                      </span>
                      <span className="link-underline mt-1 inline-block text-[11px] uppercase tracking-[0.2em] text-gold-300">
                        {promo.ctaLabel} →
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
