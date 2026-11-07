"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/components/store/cart-store";
import { useWishlist, useWishlistHas } from "@/components/store/wishlist-store";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cn } from "@/lib/utils";

export interface AddToCartPanelProps {
  productId: number;
  variantId: number | null;
  slug: string;
  name: string;
  variantName: string | null;
  sku: string;
  image: string;
  /** effective unit price (variant override ?? product price), whole BDT */
  price: number;
  /** effective stock for the selected variant/product */
  maxQty: number;
  soldOut: boolean;
}

/** Quantity stepper + Add to cart / Buy now + wishlist toggle. */
export function AddToCartPanel(props: AddToCartPanelProps) {
  const {
    productId,
    variantId,
    slug,
    name,
    variantName,
    sku,
    image,
    price,
    maxQty,
    soldOut,
  } = props;

  const router = useRouter();
  const [qty, setQty] = useState(1);
  const inWishlist = useWishlistHas(productId);
  const toggleWishlist = useWishlist((s) => s.toggle);

  function addToCart() {
    useCart.getState().addItem({
      productId,
      variantId,
      slug,
      name,
      variantName,
      sku,
      image,
      price,
      qty,
      maxQty,
    });
    useCart.getState().open();
    toast.success("Added to cart", { description: variantName ? `${name} — ${variantName}` : name });
  }

  function buyNow() {
    useCart.getState().addItem({
      productId,
      variantId,
      slug,
      name,
      variantName,
      sku,
      image,
      price,
      qty,
      maxQty,
    });
    router.push("/checkout");
  }

  return (
    <div className="space-y-4">
      <QuantityStepper value={qty} onChange={setQty} max={maxQty} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button size="lg" onClick={addToCart} disabled={soldOut} className="w-full">
          {soldOut ? "Sold out" : "Add to cart"}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={buyNow}
          disabled={soldOut}
          className="w-full"
        >
          Buy now
        </Button>
      </div>

      <button
        type="button"
        onClick={() => toggleWishlist(productId)}
        aria-pressed={inWishlist}
        className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink"
      >
        <Heart
          className={cn("h-4 w-4", inWishlist && "fill-gold-500 text-gold-500")}
          aria-hidden
        />
        {inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      </button>
    </div>
  );
}
