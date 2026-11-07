import { NextResponse } from "next/server";
import { listProducts } from "@/lib/queries";

/** Live search endpoint for the header search overlay — top 6 matches. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }
  try {
    const { items } = await listProducts({ search: q, perPage: 6 });
    return NextResponse.json({
      items: items.map((product) => ({
        name: product.name,
        slug: product.slug,
        price: product.price,
        image: product.images[0] ?? null,
      })),
    });
  } catch {
    // DB unreachable — respond with an empty result set instead of a 500
    return NextResponse.json({ items: [] });
  }
}
