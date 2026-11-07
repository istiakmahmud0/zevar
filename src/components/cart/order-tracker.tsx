import { Check, CircleAlert } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn, formatDateTime } from "@/lib/utils";

/**
 * Order progress UI shared by /track-order, /order/[orderNumber] and the
 * account order detail page. Pure/presentational (no hooks), so it renders in
 * both server and client trees.
 */

export type OrderStatusValue =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_TONES: Record<OrderStatusValue, BadgeTone> = {
  pending: "neutral",
  confirmed: "new",
  processing: "new",
  shipped: "sale",
  delivered: "sale",
  cancelled: "soldout",
};

export function OrderStatusBadge({ status }: { status: OrderStatusValue }) {
  return <Badge tone={STATUS_TONES[status]}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function paymentMethodLabel(method: "cod" | "bkash" | "nagad"): string {
  if (method === "cod") return "Cash on Delivery";
  if (method === "bkash") return "bKash";
  return "Nagad";
}

const STEPS: { status: Exclude<OrderStatusValue, "cancelled">; label: string }[] = [
  { status: "pending", label: "Placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "processing", label: "Processing" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

export interface TrackerEvent {
  status: OrderStatusValue;
  note: string | null;
  createdAt: string | Date;
}

export interface OrderTrackerProps {
  status: OrderStatusValue;
  events?: TrackerEvent[];
  className?: string;
}

export function OrderTracker({ status, events = [], className }: OrderTrackerProps) {
  const cancelled = status === "cancelled";
  const currentIndex = STEPS.findIndex((s) => s.status === status);

  return (
    <div className={className}>
      {cancelled ? (
        <p
          role="status"
          className="flex items-start gap-2 border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>
            This order was cancelled. If this is unexpected, contact us with your order number and
            we will help.
          </span>
        </p>
      ) : (
        <ol className="grid grid-cols-5" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const done = i < currentIndex;
            const current = i === currentIndex;
            return (
              <li
                key={step.status}
                className="relative flex flex-col items-center text-center"
                aria-current={current ? "step" : undefined}
              >
                {i > 0 && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute right-[calc(50%+18px)] top-[17px] h-0.5 w-[calc(100%-36px)]",
                      done || current ? "bg-emerald-900/40" : "bg-line"
                    )}
                  />
                )}
                <span
                  aria-hidden
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
                    done && "border-emerald-900 bg-emerald-900 text-white",
                    current && "border-gold-500 bg-gold-500 text-ink ring-4 ring-gold-300/40",
                    !done && !current && "border-line bg-white text-transparent"
                  )}
                >
                  {done && <Check className="h-4 w-4" strokeWidth={2.5} />}
                  {current && <span className="h-2 w-2 rounded-full bg-ink" />}
                </span>
                <span
                  className={cn(
                    "mt-2 text-[10px] uppercase tracking-[0.14em] sm:text-[11px]",
                    current ? "font-medium text-ink" : done ? "text-emerald-900" : "text-muted"
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {events.length > 0 && (
        <div className="mt-10">
          <h3 className="text-xs uppercase tracking-[0.2em] text-muted">Timeline</h3>
          <ol className="mt-4 ml-1 border-l border-line">
            {[...events]
              .reverse()
              .map((event, i) => (
                <li key={`${event.status}-${i}`} className="relative pb-6 pl-6 last:pb-0">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full",
                      i === 0 ? "bg-gold-500" : "bg-line"
                    )}
                  />
                  <p className="text-sm font-medium text-ink">
                    {event.status === "pending" ? "Order placed" : ORDER_STATUS_LABELS[event.status]}
                  </p>
                  {event.note && <p className="mt-0.5 text-xs text-muted">{event.note}</p>}
                  <p className="mt-1 text-[11px] uppercase tracking-[0.1em] text-muted">
                    {formatDateTime(event.createdAt)}
                  </p>
                </li>
              ))}
          </ol>
        </div>
      )}
    </div>
  );
}
