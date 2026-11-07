import { z } from "zod";

/**
 * Shared zod schemas for storefront forms (checkout, auth, addresses).
 * Safe to import from client components — no server-only dependencies.
 */

/** Bangladeshi mobile numbers: 11 digits starting 01[3-9]. */
export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
export const BD_PHONE_MESSAGE = "Enter a valid BD phone number (01XXXXXXXXX)";

/* ------------------------------ Checkout ------------------------------ */

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name"),
  email: z.string().email("Enter a valid email address").optional().or(z.literal("")),
  phone: z.string().trim().regex(BD_PHONE_REGEX, BD_PHONE_MESSAGE),
  division: z.string().min(1, "Select a division"),
  district: z.string().min(1, "Select a district"),
  addressLine: z.string().trim().min(10, "Address must be at least 10 characters"),
  postcode: z.string().trim().max(10, "Postcode is too long").optional(),
  notes: z.string().max(500, "Notes must be 500 characters or fewer").optional(),
  paymentMethod: z.enum(["cod", "bkash", "nagad"]),
  trxId: z.string().trim().max(60).optional(),
  senderNumber: z.string().trim().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/**
 * Manual-mode payment check (bKash / Nagad "send money, then submit TrxID").
 * Deliberately NOT part of the shared schema: in v1, gateway-mode orders are
 * completed via customer contact and carry no TrxID. Apply this conditionally
 * on the method's configured mode — on the client before submit, and on the
 * server after resolving the mode from settings.
 */
export function manualPaymentFieldErrors(data: CheckoutInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (data.paymentMethod === "cod") return errors;
  if (!data.trxId || data.trxId.trim().length < 6) {
    errors.trxId = `Enter the TrxID from your ${
      data.paymentMethod === "bkash" ? "bKash" : "Nagad"
    } payment SMS`;
  }
  if (data.senderNumber && !BD_PHONE_REGEX.test(data.senderNumber)) {
    errors.senderNumber = BD_PHONE_MESSAGE;
  }
  return errors;
}

/* -------------------------------- Auth -------------------------------- */

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z.string().trim().regex(BD_PHONE_REGEX, BD_PHONE_MESSAGE).optional().or(z.literal("")),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type RegisterInput = z.infer<typeof registerSchema>;

/* ------------------------------ Addresses ------------------------------ */

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required (e.g. Home)").max(60),
  fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
  phone: z.string().trim().regex(BD_PHONE_REGEX, BD_PHONE_MESSAGE),
  division: z.string().min(1, "Select a division"),
  district: z.string().min(1, "Select a district"),
  addressLine: z.string().trim().min(10, "Address must be at least 10 characters"),
  postcode: z.string().trim().max(10, "Postcode is too long").optional(),
});

export type AddressInput = z.infer<typeof addressSchema>;

/** Cart line accepted by the placeOrder server action (re-priced server-side). */
export const cartLineSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable(),
  qty: z.number().int().min(1).max(99),
});

export type CartLineInput = z.infer<typeof cartLineSchema>;
