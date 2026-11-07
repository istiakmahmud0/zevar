"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { updateOrderStatus, updatePaymentStatus } from "@/lib/actions/admin/orders";
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/actions/admin/types";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-emerald-900 focus:outline-none";

export function OrderStatusControl({
  orderId,
  current,
}: {
  orderId: number;
  current: OrderStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<OrderStatus>(current);
  const [note, setNote] = useState("");

  function save() {
    startTransition(async () => {
      const res = await updateOrderStatus({ orderId, status, note });
      if (res?.error) toast.error(res.error);
      else {
        toast.success(res?.success ?? "Order updated.");
        setNote("");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="order-status"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          Fulfilment status
        </label>
        <select
          id="order-status"
          className={inputCls}
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="order-note"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          Timeline note (optional)
        </label>
        <textarea
          id="order-note"
          className={`${inputCls} min-h-16 resize-y`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Handed over to Steadfast courier, consignment #…"
        />
      </div>
      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 bg-emerald-900 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="h-3.5 w-3.5" aria-hidden />}
        Update status
      </button>
    </div>
  );
}

export function PaymentStatusControl({
  orderId,
  current,
  method,
  manual,
}: {
  orderId: number;
  current: PaymentStatus;
  method: string;
  manual: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<PaymentStatus>(current);

  function apply(next: PaymentStatus) {
    setStatus(next);
    startTransition(async () => {
      const res = await updatePaymentStatus({ orderId, paymentStatus: next });
      if (res?.error) toast.error(res.error);
      else {
        toast.success(res?.success ?? "Payment updated.");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="payment-status"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          Payment status · via {method.toUpperCase()}
        </label>
        <select
          id="payment-status"
          className={inputCls}
          value={status}
          onChange={(e) => apply(e.target.value as PaymentStatus)}
          disabled={pending}
        >
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {manual && current !== "paid" ? (
        <button
          type="button"
          onClick={() => apply("paid")}
          disabled={pending}
          className="inline-flex w-full items-center justify-center gap-2 border border-emerald-900 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-emerald-900 transition-colors hover:bg-emerald-900 hover:text-white disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
          )}
          Verify &amp; mark paid
        </button>
      ) : null}
    </div>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 border border-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
    >
      <Printer className="h-3.5 w-3.5" aria-hidden />
      Print
    </button>
  );
}
