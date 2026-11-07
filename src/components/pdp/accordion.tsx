import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface AccordionProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

/** Native `<details>` accordion with a plus icon that rotates to × when open. */
export function Accordion({ title, children, defaultOpen = false, className }: AccordionProps) {
  return (
    <details className={cn("group border-b border-line", className)} open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:text-emerald-900 [&::-webkit-details-marker]:hidden">
        {title}
        <Plus
          className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
          aria-hidden
        />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}
