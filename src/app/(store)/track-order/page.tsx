import type { Metadata } from "next";
import { TrackOrderView } from "@/components/cart/track-order-view";

export const metadata: Metadata = {
  title: "Track Order",
  description:
    "Track your Zevar by Zahid order — enter your order number and the phone number used at checkout.",
};

interface TrackOrderPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TrackOrderPage({ searchParams }: TrackOrderPageProps) {
  const resolved = await searchParams;
  const orderParam = typeof resolved.order === "string" ? resolved.order : "";
  return <TrackOrderView initialOrderNumber={orderParam} />;
}
