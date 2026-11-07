import type { Metadata } from "next";
import { WishlistView } from "@/components/cart/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "The Zevar by Zahid pieces you have saved for later.",
};

export default function WishlistPage() {
  return <WishlistView />;
}
