/**
 * Admin UI kit — server-safe presentational primitives.
 * (Client-interactive pieces live in their own "use client" files.)
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* --------------------------- page header --------------------------- */

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
    </div>
  );
}

/* ------------------------------ cards ------------------------------ */

export function Card({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("border border-line bg-white", className)}>
      {title || actions ? (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          {title ? (
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink">{title}</h2>
          ) : (
            <span />
          )}
          {actions}
        </header>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
}) {
  const inner = (
    <>
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </>
  );
  return href ? (
    <Link
      href={href}
      className="block border border-line bg-white p-5 transition-colors hover:border-emerald-900"
    >
      {inner}
    </Link>
  ) : (
    <div className="border border-line bg-white p-5">{inner}</div>
  );
}

/* --------------------------- form layout --------------------------- */

export function FormGrid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 }) {
  return (
    <div className={cn("grid gap-4", cols === 2 && "sm:grid-cols-2")}>{children}</div>
  );
}

export function FormRow({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {label}
        {required ? <span className="ml-1 text-gold-500" aria-hidden>*</span> : null}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------ table ------------------------------ */

export function AdminTable({
  head,
  children,
  className,
}: {
  head: ReactNode[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto border border-line bg-white", className)}>
      <table className="w-full min-w-[640px] text-left text-sm text-ink">
        <thead className="sticky top-0 z-10 bg-cream/95 backdrop-blur">
          <tr>
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap border-b border-line px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-muted">
        {message}
      </td>
    </tr>
  );
}

/* ------------------------------ badge ------------------------------ */

export type StatusTone =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "paid"
  | "failed"
  | "refunded"
  | "active"
  | "inactive"
  | "neutral"
  | "gold";

const toneClasses: Record<StatusTone, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-sky-50 text-sky-800 border-sky-200",
  processing: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-cyan-50 text-cyan-800 border-cyan-200",
  delivered: "bg-emerald-50 text-emerald-900 border-emerald-200",
  cancelled: "bg-red-50 text-red-800 border-red-200",
  paid: "bg-emerald-50 text-emerald-900 border-emerald-200",
  failed: "bg-red-50 text-red-800 border-red-200",
  refunded: "bg-slate-100 text-slate-700 border-slate-300",
  active: "bg-emerald-50 text-emerald-900 border-emerald-200",
  inactive: "bg-neutral-100 text-neutral-600 border-neutral-300",
  neutral: "bg-cream text-muted border-line",
  gold: "bg-gold-500/15 text-[#7a5f22] border-gold-300",
};

const labelOverrides: Partial<Record<StatusTone, string>> = {
  active: "Active",
  inactive: "Hidden",
};

export function StatusBadge({
  tone = "neutral",
  label,
  className,
}: {
  tone?: StatusTone;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
        toneClasses[tone],
        className
      )}
    >
      {label ?? labelOverrides[tone] ?? tone}
    </span>
  );
}

export function FlagBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap border border-gold-300 bg-gold-500/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#7a5f22]">
      {children}
    </span>
  );
}

/* ---------------------------- pagination ---------------------------- */

export function buildQuery(
  basePath: string,
  params: Record<string, string | number | undefined>,
  overrides: Record<string, string | number | undefined>
): string {
  const merged: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && k !== "page") merged[k] = v;
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (v !== undefined && v !== "") merged[k] = v;
  }
  const qs = new URLSearchParams(
    Object.entries(merged).map(([k, v]) => [k, String(v)])
  ).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({
  basePath,
  page,
  totalPages,
  params = {},
}: {
  basePath: string;
  page: number;
  totalPages: number;
  params?: Record<string, string | number | undefined>;
}) {
  if (totalPages <= 1) return null;
  const pages: number[] = [];
  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, from + 4);
  for (let p = from; p <= to; p++) pages.push(p);

  const linkCls =
    "flex h-8 min-w-8 items-center justify-center border border-line bg-white px-2 text-xs text-ink transition-colors hover:border-emerald-900";

  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center gap-1.5">
      {page > 1 ? (
        <Link
          href={buildQuery(basePath, params, { page: page - 1 })}
          className={cn(linkCls, "px-2.5")}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </Link>
      ) : null}
      {pages.map((p) => (
        <Link
          key={p}
          href={buildQuery(basePath, params, { page: p })}
          aria-current={p === page ? "page" : undefined}
          className={cn(
            linkCls,
            p === page && "border-emerald-900 bg-emerald-900 text-white hover:border-emerald-900 hover:bg-emerald-900 hover:text-white"
          )}
        >
          {p}
        </Link>
      ))}
      {page < totalPages ? (
        <Link
          href={buildQuery(basePath, params, { page: page + 1 })}
          className={cn(linkCls, "px-2.5")}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}

/* ------------------------------ misc ------------------------------ */

export function Thumb({
  src,
  alt,
  className,
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        aria-hidden
        className={cn(
          "flex items-center justify-center border border-line bg-cream text-[10px] uppercase tracking-wider text-muted",
          className
        )}
      >
        No image
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cn("border border-line object-cover", className)} />;
}
