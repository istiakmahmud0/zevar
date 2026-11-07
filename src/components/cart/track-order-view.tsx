"use client";

import { useState, type FormEvent } from "react";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  OrderStatusBadge,
  OrderTracker,
  paymentMethodLabel,
  type OrderStatusValue,
} from "@/components/cart/order-tracker";
import { trackOrder, type TrackOrderState } from "@/lib/actions/checkout";
import { BD_PHONE_REGEX } from "@/lib/validators";
import { formatBDT, formatDateTime } from "@/lib/utils";

export function TrackOrderView({ initialOrderNumber = "" }: { initialOrderNumber?: string }) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackOrderState["order"] | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const normalizedOrder = orderNumber.trim().toUpperCase();
    const normalizedPhone = phone.trim();
    if (!normalizedOrder) {
      setError("Enter the order number from your confirmation (e.g. ZV202611071234).");
      return;
    }
    if (!BD_PHONE_REGEX.test(normalizedPhone)) {
      setError("Enter the BD phone number you used at checkout (01XXXXXXXXX).");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("orderNumber", normalizedOrder);
      formData.set("phone", normalizedPhone);
      const res = await trackOrder(null, formData);
      if (res.ok && res.order) {
        setResult(res.order);
      } else {
        setResult(null);
        setError(res.error ?? "No order found with this number and phone.");
      }
    } catch {
      setError("Could not look up your order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-x section-y">
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-500">Where is my order?</p>
          <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
            Track Order
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            Enter your order number and the phone number you used at checkout.
          </p>
        </header>

        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-10 border border-line bg-cream/40 p-6 sm:p-8"
          aria-label="Track your order"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="track-order-number"
                className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted"
              >
                Order number
              </label>
              <Input
                id="track-order-number"
                name="orderNumber"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="ZV202611071234"
                autoComplete="off"
                autoCapitalize="characters"
              />
            </div>
            <div>
              <label
                htmlFor="track-phone"
                className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted"
              >
                Phone number
              </label>
              <Input
                id="track-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </div>
          </div>
          <Button type="submit" className="mt-6 w-full sm:w-auto" loading={loading} disabled={loading}>
            {loading ? "Searching…" : "Track order"}
          </Button>
          <p
            role="status"
            aria-live="polite"
            className={error ? "mt-4 text-sm text-red-600" : "sr-only"}
          >
            {error ?? ""}
          </p>
        </form>

        {result && (
          <section
            aria-labelledby="tracked-order-heading"
            className="mt-10 border border-line p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="tracked-order-heading"
                className="font-serif text-2xl font-medium tracking-[0.06em] text-ink"
              >
                {result.orderNumber}
              </h2>
              <OrderStatusBadge status={result.status as OrderStatusValue} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">Placed</dt>
                <dd className="mt-1 text-ink">{formatDateTime(result.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">Total</dt>
                <dd className="mt-1 font-medium text-ink">{formatBDT(result.total)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">Payment</dt>
                <dd className="mt-1 text-ink">{paymentMethodLabel(result.paymentMethod)}</dd>
              </div>
            </dl>

            <OrderTracker
              status={result.status as OrderStatusValue}
              events={result.events}
              className="mt-8"
            />
          </section>
        )}

        {!result && !error && (
          <div className="mt-10 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] text-muted">
            <PackageSearch className="h-4 w-4 text-gold-500" aria-hidden />
            Your order status will appear here
          </div>
        )}
      </div>
    </div>
  );
}
