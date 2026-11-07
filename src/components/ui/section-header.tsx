import Link from "next/link";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  className?: string;
}

export function SectionHeader({ eyebrow, title, subtitle, viewAllHref, className }: SectionHeaderProps) {
  return (
    <div className={cn("text-center", className)}>
      {eyebrow && (
        <p className="text-xs uppercase tracking-[0.25em] text-gold-500">{eyebrow}</p>
      )}
      <h2 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {subtitle}
        </p>
      )}
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="link-underline mt-6 inline-block text-xs uppercase tracking-[0.18em] text-ink"
        >
          View all →
        </Link>
      )}
    </div>
  );
}
