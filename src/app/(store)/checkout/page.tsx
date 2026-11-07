import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customerAddresses } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import {
  CheckoutForm,
  type CheckoutDefaultAddress,
} from "@/components/cart/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Secure Zevar by Zahid checkout — cash on delivery, bKash and Nagad, delivered across Bangladesh.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [settings, customer] = await Promise.all([getSettings(), getCustomerSession()]);

  // Prefill from the signed-in customer's default address (if any).
  let defaultAddress: CheckoutDefaultAddress | null = null;
  if (customer) {
    const addresses = await db
      .select()
      .from(customerAddresses)
      .where(eq(customerAddresses.customerId, customer.id))
      .orderBy(desc(customerAddresses.isDefault), desc(customerAddresses.createdAt))
      .limit(1);
    const addr = addresses[0];
    if (addr) {
      defaultAddress = {
        fullName: addr.fullName,
        phone: addr.phone,
        division: addr.division,
        district: addr.district,
        addressLine: addr.addressLine,
        postcode: addr.postcode,
      };
    }
  }

  return (
    <CheckoutForm
      settings={{ shipping: settings.shipping, payment: settings.payment }}
      customer={
        customer ? { name: customer.name, email: customer.email, phone: customer.phone } : null
      }
      defaultAddress={defaultAddress}
    />
  );
}
