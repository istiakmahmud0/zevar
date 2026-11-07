import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description:
    "Review the pieces in your Zevar by Zahid cart — cash on delivery, bKash and Nagad accepted across Bangladesh.",
};

export default async function CartPage() {
  const { shipping } = await getSettings();
  return <CartView shipping={shipping} />;
}
