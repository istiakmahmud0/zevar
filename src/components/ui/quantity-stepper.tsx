"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  /** stock available; stepper clamps 1..max */
  max: number;
  className?: string;
}

export function QuantityStepper({ value, onChange, max, className }: QuantityStepperProps) {
  const upper = Math.max(1, max);
  const clamp = (n: number) => Math.max(1, Math.min(n, upper));

  return (
    <div className={cn("inline-flex items-stretch", className)} role="group" aria-label="Quantity">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= 1}
        className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-40 disabled:pointer-events-none"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label="Quantity"
        value={value}
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          if (!Number.isNaN(n)) onChange(clamp(n));
        }}
        className="w-12 border-y border-line bg-white text-center text-sm text-ink focus:outline-none"
      />
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= upper}
        className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:border-ink disabled:opacity-40 disabled:pointer-events-none"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
