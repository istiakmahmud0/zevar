"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  totalPages: number;
  /** builds an href for a page, preserving all other params */
  hrefFor: (page: number) => string;
  className?: string;
}

/** 1 … (p-1) p (p+1) … N with ellipsis gaps. */
function pageItems(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const items: (number | "gap")[] = [1];
  if (page > 3) items.push("gap");
  const from = Math.max(2, page - 1);
  const to = Math.min(totalPages - 1, page + 1);
  for (let p = from; p <= to; p++) items.push(p);
  if (page < totalPages - 2) items.push("gap");
  items.push(totalPages);
  return items;
}

const pageLinkClasses =
  "flex h-10 min-w-10 items-center justify-center border border-line px-2 text-sm text-ink transition-colors hover:border-ink";

export function Pagination({ page, totalPages, hrefFor, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const items = pageItems(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-center gap-2", className)}
    >
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          rel="prev"
          aria-label="Previous page"
          className={cn(pageLinkClasses, "px-3")}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span aria-disabled="true" className={cn(pageLinkClasses, "pointer-events-none px-3 opacity-40")}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </span>
      )}

      {items.map((item, i) =>
        typeof item === "number" ? (
          item === page ? (
            <span
              key={i}
              aria-current="page"
              className={cn(pageLinkClasses, "border-ink bg-ink font-medium text-white")}
            >
              {item}
            </span>
          ) : (
            <Link
              key={i}
              href={hrefFor(item)}
              aria-label={`Go to page ${item}`}
              className={pageLinkClasses}
            >
              {item}
            </Link>
          )
        ) : (
          <span key={i} aria-hidden className="px-1 text-muted">
            …
          </span>
        )
      )}

      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          rel="next"
          aria-label="Next page"
          className={cn(pageLinkClasses, "px-3")}
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span aria-disabled="true" className={cn(pageLinkClasses, "pointer-events-none px-3 opacity-40")}>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
