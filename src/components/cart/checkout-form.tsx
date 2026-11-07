"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Copy, Lock, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/store/cart-store";
import { useCartItems } from "@/components/cart/cart-view";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select, Textarea } from "@/components/ui/input";
import { BD_DIVISIONS, districtsOf } from "@/lib/bd-locations";
import { placeOrder, type PlaceOrderState } from "@/lib/actions/checkout";
import {
  resolvePaymentMethods,
  type PaymentMethodId,
} from "@/lib/payments";
import { checkoutSchema, manualPaymentFieldErrors } from "@/lib/validators";
import type { PaymentSettings, ShippingSettings } from "@/lib/settings";
import { cn, formatBDT } from "@/lib/utils";

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string | null;
}

export interface CheckoutDefaultAddress {
  fullName: string;
  phone: string;
  division: string;
  district: string;
  addressLine: string;
  postcode: string | null;
}

export interface CheckoutSettings {
  shipping: ShippingSettings;
  payment: PaymentSettings;
}

interface FormValues {
  customerName: string;
  phone: string;
  email: string;
  division: string;
  district: string;
  addressLine: string;
  postcode: string;
  notes: string;
  paymentMethod: PaymentMethodId;
  trxId: string;
  senderNumber: string;
}

const solidButtonLink =
  "inline-flex items-center justify-center gap-2 rounded-none uppercase tracking-[0.18em] font-medium transition-colors bg-emerald-900 text-white hover:bg-emerald-800 px-8 py-4 text-[13px]";

/**
 * Mirror of computeShippingFee from the server-only settings module, used for
 * the live estimate here. The placeOrder action recomputes it server-side —
 * that value is authoritative.
 */
function estimateShippingFee(
  shipping: ShippingSettings,
  division: string,
  subtotal: number
): number {
  if (shipping.freeShippingOver != null && subtotal >= shipping.freeShippingOver) return 0;
  return division === "Dhaka" ? shipping.insideDhaka : shipping.outsideDhaka;
}

export function CheckoutForm({
  settings,
  customer,
  defaultAddress,
}: {
  settings: CheckoutSettings;
  customer: CheckoutCustomer | null;
  defaultAddress: CheckoutDefaultAddress | null;
}) {
  const router = useRouter();
  const { items, mounted } = useCartItems();
  const clearCart = useCart((s) => s.clear);

  const paymentMethods = useMemo(
    () => resolvePaymentMethods(settings.payment),
    [settings.payment]
  );

  const [values, setValues] = useState<FormValues>(() => ({
    customerName: customer?.name ?? "",
    phone: customer?.phone ?? defaultAddress?.phone ?? "",
    email: customer?.email ?? "",
    division: defaultAddress?.division ?? "",
    district: defaultAddress?.district ?? "",
    addressLine: defaultAddress?.addressLine ?? "",
    postcode: defaultAddress?.postcode ?? "",
    notes: "",
    paymentMethod: paymentMethods[0]?.id ?? "cod",
    trxId: "",
    senderNumber: "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set right before clearCart() on order success so the empty-cart guard
  // below doesn't fire for the now-empty cart and win the navigation race
  // with router.push(`/order/…`).
  const placedRef = useRef(false);

  // Empty cart guard — bounce back to /cart (but never after a placed order).
  useEffect(() => {
    if (mounted && items.length === 0 && !placedRef.current) router.replace("/cart");
  }, [mounted, items.length, router]);

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  }

  function onDivisionChange(division: string) {
    const districts = districtsOf(division);
    setValues((v) => ({
      ...v,
      division,
      district: districts.includes(v.district) ? v.district : "",
    }));
    setErrors((e) => {
      const next = { ...e };
      delete next.division;
      delete next.district;
      return next;
    });
  }

  if (!mounted) return <CheckoutSkeleton />;

  if (items.length === 0) {
    return (
      <div className="container-x section-y">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add a piece to your cart before checking out."
          action={
            <Link href="/cart" className={solidButtonLink}>
              Back to cart
            </Link>
          }
        />
      </div>
    );
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shippingFee = estimateShippingFee(settings.shipping, values.division, subtotal);
  const total = subtotal + shippingFee;
  const freeShipping =
    settings.shipping.freeShippingOver != null && subtotal >= settings.shipping.freeShippingOver;

  const selectedMethod = paymentMethods.find((m) => m.id === values.paymentMethod);
  const manualPayment =
    selectedMethod &&
    selectedMethod.id !== "cod" &&
    settings.payment[selectedMethod.id].mode === "manual"
      ? settings.payment[selectedMethod.id]
      : null;

  async function copyMerchantNumber(number: string, label: string) {
    try {
      await navigator.clipboard.writeText(number);
      toast.success(`${label} number copied`);
    } catch {
      toast.error("Could not copy — please note the number manually");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setServerError(null);

    const parsed = checkoutSchema.safeParse(values);
    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
    }
    // A TrxID is only required in manual bKash / Nagad mode — gateway-mode
    // orders (v1) are completed via customer contact, without a TrxID.
    if (
      values.paymentMethod !== "cod" &&
      settings.payment[values.paymentMethod].mode === "manual"
    ) {
      Object.assign(fieldErrors, manualPaymentFieldErrors(values));
    }
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      const firstKey = Object.keys(fieldErrors)[0];
      if (firstKey) {
        document.getElementById(`checkout-${firstKey}`)?.focus();
      }
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("customerName", values.customerName);
      formData.set("phone", values.phone);
      formData.set("email", values.email);
      formData.set("division", values.division);
      formData.set("district", values.district);
      formData.set("addressLine", values.addressLine);
      formData.set("postcode", values.postcode);
      formData.set("notes", values.notes);
      formData.set("paymentMethod", values.paymentMethod);
      formData.set("trxId", values.trxId);
      formData.set("senderNumber", values.senderNumber);
      formData.set(
        "items",
        JSON.stringify(
          items.map((i) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty }))
        )
      );

      const result: PlaceOrderState = await placeOrder(null, formData);
      if (result.ok && result.orderNumber) {
        placedRef.current = true;
        clearCart();
        router.push(`/order/${result.orderNumber}`);
        return;
      }
      setServerError(result.error ?? "Could not place your order. Please try again.");
      if (result.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...result.fieldErrors }));
      }
      setSubmitting(false);
    } catch {
      setServerError("Something went wrong placing your order. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="container-x section-y" aria-label="Checkout">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold-500">Almost yours</p>
          <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">Checkout</h1>
        </div>
        <Link
          href="/cart"
          className="link-underline text-xs uppercase tracking-[0.18em] text-ink"
        >
          Edit cart
        </Link>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
        {/* ------------------------------ Form column ------------------------------ */}
        <div className="space-y-12">
          {/* Contact */}
          <section aria-labelledby="checkout-contact-heading">
            <h2 id="checkout-contact-heading" className="font-serif text-2xl font-medium text-ink">
              Contact
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="checkout-customerName" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Full name
                </label>
                <Input
                  id="checkout-customerName"
                  name="customerName"
                  autoComplete="name"
                  value={values.customerName}
                  onChange={(e) => setField("customerName", e.target.value)}
                  error={errors.customerName}
                  placeholder="Zahid Hasan"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Phone (BD)
                </label>
                <Input
                  id="checkout-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  error={errors.phone}
                  placeholder="01XXXXXXXXX"
                />
              </div>
              <div>
                <label htmlFor="checkout-email" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Email (optional)
                </label>
                <Input
                  id="checkout-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(e) => setField("email", e.target.value)}
                  error={errors.email}
                  placeholder="you@example.com"
                />
              </div>
            </div>
          </section>

          {/* Delivery */}
          <section aria-labelledby="checkout-delivery-heading">
            <h2 id="checkout-delivery-heading" className="font-serif text-2xl font-medium text-ink">
              Delivery Address
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-division" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Division
                </label>
                <Select
                  id="checkout-division"
                  name="division"
                  value={values.division}
                  onChange={(e) => onDivisionChange(e.target.value)}
                  error={errors.division}
                >
                  <option value="">Select division</option>
                  {Object.keys(BD_DIVISIONS).map((division) => (
                    <option key={division} value={division}>
                      {division}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label htmlFor="checkout-district" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  District
                </label>
                <Select
                  id="checkout-district"
                  name="district"
                  value={values.district}
                  onChange={(e) => setField("district", e.target.value)}
                  error={errors.district}
                  disabled={!values.division}
                >
                  <option value="">{values.division ? "Select district" : "Select division first"}</option>
                  {districtsOf(values.division).map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="checkout-addressLine" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Address line
                </label>
                <Textarea
                  id="checkout-addressLine"
                  name="addressLine"
                  autoComplete="street-address"
                  value={values.addressLine}
                  onChange={(e) => setField("addressLine", e.target.value)}
                  error={errors.addressLine}
                  placeholder="House / Road / Area, landmark details"
                />
              </div>
              <div>
                <label htmlFor="checkout-postcode" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Postcode (optional)
                </label>
                <Input
                  id="checkout-postcode"
                  name="postcode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={values.postcode}
                  onChange={(e) => setField("postcode", e.target.value)}
                  error={errors.postcode}
                  placeholder="1205"
                />
              </div>
              <div>
                <label htmlFor="checkout-notes" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                  Order notes (optional)
                </label>
                <Input
                  id="checkout-notes"
                  name="notes"
                  value={values.notes}
                  onChange={(e) => setField("notes", e.target.value)}
                  error={errors.notes}
                  placeholder="Delivery instructions, gift note…"
                />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section aria-labelledby="checkout-payment-heading">
            <h2 id="checkout-payment-heading" className="font-serif text-2xl font-medium text-ink">
              Payment
            </h2>
            <fieldset className="mt-5">
              <legend className="sr-only">Payment method</legend>
              <div className="space-y-3">
                {paymentMethods.map((option) => {
                  const selected = values.paymentMethod === option.id;
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-4 border p-4 transition-colors",
                        selected
                          ? "border-emerald-900 bg-emerald-50/50"
                          : "border-line bg-white hover:border-ink"
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.id}
                        checked={selected}
                        onChange={() => {
                          setField("paymentMethod", option.id);
                          setField("trxId", "");
                          setField("senderNumber", "");
                        }}
                        className="mt-1 h-4 w-4 shrink-0 accent-emerald-900"
                        aria-labelledby={`payment-label-${option.id}`}
                      />
                      <span className="flex flex-1 items-start justify-between gap-3">
                        <span>
                          <span
                            id={`payment-label-${option.id}`}
                            className="block text-sm font-medium text-ink"
                          >
                            {option.label}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted">
                            {option.description}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className="mt-0.5 h-3 w-8 shrink-0 rounded-full"
                          style={{ backgroundColor: option.badgeColor }}
                        />
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Manual bKash / Nagad instructions */}
            {manualPayment && selectedMethod && (
              <div className="mt-4 border border-line bg-cream/60 p-5">
                <p className="text-sm font-medium text-ink">
                  Send money to this {selectedMethod.label} number
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <code className="border border-line bg-white px-4 py-2.5 text-base tracking-[0.12em] text-ink">
                    {manualPayment.number}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyMerchantNumber(manualPayment.number, selectedMethod.label)}
                    aria-label={`Copy ${selectedMethod.label} number`}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden /> Copy
                  </Button>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {manualPayment.note} Then enter the TrxID below so we can verify your payment.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="checkout-trxId" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                      Transaction ID (TrxID)
                    </label>
                    <Input
                      id="checkout-trxId"
                      name="trxId"
                      value={values.trxId}
                      onChange={(e) => setField("trxId", e.target.value.toUpperCase())}
                      error={errors.trxId}
                      placeholder="e.g. 9F7A2C1B4D"
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-senderNumber" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
                      Sender number (optional)
                    </label>
                    <Input
                      id="checkout-senderNumber"
                      name="senderNumber"
                      type="tel"
                      inputMode="tel"
                      value={values.senderNumber}
                      onChange={(e) => setField("senderNumber", e.target.value)}
                      error={errors.senderNumber}
                      placeholder="01XXXXXXXXX"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Gateway mode (when credentials + settings enable it) */}
            {selectedMethod &&
              selectedMethod.id !== "cod" &&
              settings.payment[selectedMethod.id].mode === "gateway" && (
                <p className="mt-4 border border-line bg-cream/60 px-5 py-4 text-xs leading-relaxed text-muted">
                  Place your order — our team will contact you to complete payment securely.
                </p>
              )}
          </section>
        </div>

        {/* ----------------------------- Summary column ----------------------------- */}
        <aside className="h-fit border border-line bg-white p-6 sm:p-8 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl font-medium text-ink">Your Order</h2>
          <ul className="mt-5 space-y-4 border-b border-line pb-5">
            {items.map((item) => (
              <li key={`${item.productId}-${item.variantId ?? "base"}`} className="flex gap-3">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-cream">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex flex-1 items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium leading-snug text-ink">{item.name}</p>
                    {item.variantName && (
                      <p className="mt-0.5 text-xs text-muted">{item.variantName}</p>
                    )}
                    <p className="mt-0.5 text-xs text-muted">Qty: {item.qty}</p>
                  </div>
                  <p className="text-sm font-medium text-ink">{formatBDT(item.price * item.qty)}</p>
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium text-ink">{formatBDT(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd className={cn("font-medium", freeShipping ? "text-emerald-900" : "text-ink")}>
                {freeShipping ? "Free" : formatBDT(shippingFee)}
              </dd>
            </div>
          </dl>
          {!values.division && !freeShipping && (
            <p className="mt-2 text-[11px] text-muted">
              Outside-Dhaka rate shown — select your division for the exact fee.
            </p>
          )}

          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-sm font-medium uppercase tracking-[0.14em] text-ink">Total</span>
            <span className="text-xl font-medium text-ink">{formatBDT(total)}</span>
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-6 w-full"
            loading={submitting}
            disabled={submitting}
          >
            {submitting ? "Placing order…" : "Place Order"}
          </Button>

          <p
            role="status"
            aria-live="polite"
            className={cn("mt-3 text-sm", serverError ? "text-red-600" : "sr-only")}
          >
            {serverError ?? ""}
          </p>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted">
            <Lock className="h-3 w-3" aria-hidden /> Secure checkout
          </p>
        </aside>
      </div>
    </form>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="container-x section-y" aria-hidden>
      <div className="h-3 w-24 bg-cream" />
      <div className="mt-4 h-10 w-56 bg-cream" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
        <div className="space-y-8">
          <div className="h-8 w-40 animate-pulse bg-cream" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-12 animate-pulse bg-cream sm:col-span-2" />
            <div className="h-12 animate-pulse bg-cream" />
            <div className="h-12 animate-pulse bg-cream" />
          </div>
          <div className="h-8 w-48 animate-pulse bg-cream" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-12 animate-pulse bg-cream" />
            <div className="h-12 animate-pulse bg-cream" />
            <div className="h-28 animate-pulse bg-cream sm:col-span-2" />
          </div>
        </div>
        <div className="h-96 animate-pulse border border-line bg-cream/60" />
      </div>
    </div>
  );
}
