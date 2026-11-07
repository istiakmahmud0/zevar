import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "sale" | "new" | "soldout" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  sale: "bg-gold-500 text-ink",
  new: "border border-emerald-900 bg-white text-emerald-900",
  soldout: "bg-ink text-white",
  neutral: "border border-line bg-cream text-muted",
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em]",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
