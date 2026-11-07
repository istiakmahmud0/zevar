import { cn, discountPercent, formatBDT } from "@/lib/utils";

export interface PriceProps {
  /** current selling price, whole BDT */
  price: number;
  /** original price; rendered struck-through when higher than price */
  comparePrice?: number | null;
  className?: string;
}

export function Price({ price, comparePrice, className }: PriceProps) {
  const onSale = discountPercent(price, comparePrice) !== null;

  return (
    <span className={cn("inline-flex items-baseline gap-2 text-sm", className)}>
      <span>
        <span className="sr-only">{onSale ? "Sale price " : "Price "}</span>
        <span className="font-medium text-ink">{formatBDT(price)}</span>
      </span>
      {onSale && (
        <span aria-hidden className="text-xs text-muted line-through">
          {formatBDT(comparePrice as number)}
        </span>
      )}
    </span>
  );
}
