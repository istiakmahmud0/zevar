/**
 * Payment method catalog for checkout.
 *
 * The storefront runs bKash / Nagad in "manual" mode by default: the customer
 * sends money to the merchant number and submits the TrxID, which staff verify
 * in the admin panel. When gateway credentials are configured, the provider
 * modules (`./bkash`, `./nagad`) can be switched on via settings (`mode:
 * "gateway"`).
 *
 * This module is shared client/server — keep it free of server-only imports
 * (the settings type below is a type-only import and is erased at compile time).
 */
import type { PaymentSettings } from "@/lib/settings";
import { BD_PHONE_REGEX } from "@/lib/validators";

export type PaymentMethodId = "cod" | "bkash" | "nagad";

export interface PaymentOption {
  id: PaymentMethodId;
  label: string;
  description: string;
  /** brand accent used for the radio card chip */
  badgeColor: string;
}

const BASE_OPTIONS: PaymentOption[] = [
  {
    id: "cod",
    label: "Cash on Delivery",
    description: "Pay cash when you receive the order",
    badgeColor: "#0B3C2E",
  },
  {
    id: "bkash",
    label: "bKash",
    description: "Send money, then enter the TrxID",
    badgeColor: "#E2136E",
  },
  {
    id: "nagad",
    label: "Nagad",
    description: "Send money, then enter the TrxID",
    badgeColor: "#F6921E",
  },
];

/** Payment options enabled in store settings, with live notes from settings. */
export function resolvePaymentMethods(payment: PaymentSettings): PaymentOption[] {
  return BASE_OPTIONS.filter((option) => payment[option.id].enabled).map((option) => ({
    ...option,
    description: payment[option.id].note || option.description,
  }));
}

export interface ManualPaymentInput {
  trxId?: string;
  senderNumber?: string;
}

export interface ManualPaymentValidation {
  ok: boolean;
  error?: string;
}

/**
 * Validate a manual bKash / Nagad payment submission (storefront mode while
 * gateway credentials are absent). COD needs nothing beyond the courier.
 */
export function validateManualPayment(
  method: PaymentMethodId,
  input: ManualPaymentInput
): ManualPaymentValidation {
  if (method === "cod") return { ok: true };

  const provider = method === "bkash" ? "bKash" : "Nagad";
  const trxId = (input.trxId ?? "").trim();

  if (trxId.length < 6) {
    return { ok: false, error: `Enter the transaction ID (TrxID) from your ${provider} payment SMS` };
  }
  if (!/^[A-Za-z0-9:-]+$/.test(trxId)) {
    return { ok: false, error: "TrxID may only contain letters, numbers, : and -" };
  }
  const senderNumber = (input.senderNumber ?? "").trim();
  if (senderNumber && !BD_PHONE_REGEX.test(senderNumber)) {
    return { ok: false, error: "Sender number must be a valid BD phone number (01XXXXXXXXX)" };
  }
  return { ok: true };
}
