import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { heroSlides } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  HeroSlidesManager,
  type HeroSlideRow,
} from "@/components/admin/hero-slides-manager";

export const metadata: Metadata = { title: "Hero slides" };

export default async function AdminHeroSlidesPage() {
  await requireAdminPage();

  const rows = await db
    .select()
    .from(heroSlides)
    .orderBy(asc(heroSlides.sortOrder), asc(heroSlides.id));

  const slides: HeroSlideRow[] = rows.map((r) => ({
    id: r.id,
    eyebrow: r.eyebrow ?? "",
    title: r.title,
    subtitle: r.subtitle ?? "",
    ctaLabel: r.ctaLabel,
    ctaUrl: r.ctaUrl,
    image: r.image,
    mobileImage: r.mobileImage,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
  }));

  return (
    <div>
      <AdminPageHeader
        title="Hero slides"
        subtitle="The homepage slideshow — first active slide leads"
        actions={
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Content
          </Link>
        }
      />
      <HeroSlidesManager slides={slides} />
    </div>
  );
}
