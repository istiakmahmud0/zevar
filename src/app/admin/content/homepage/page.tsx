import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { homepageSections } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import type { HomepageSectionType } from "@/lib/actions/admin/types";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  HomepageSectionsManager,
  type SectionRow,
} from "@/components/admin/homepage-sections-manager";

export const metadata: Metadata = { title: "Homepage sections" };

export default async function AdminHomepageSectionsPage() {
  await requireAdminPage();

  const rows = await db
    .select()
    .from(homepageSections)
    .orderBy(asc(homepageSections.sortOrder), asc(homepageSections.id));

  const sections: SectionRow[] = rows.map((r) => ({
    id: r.id,
    type: r.type as HomepageSectionType,
    title: r.title,
    subtitle: r.subtitle,
    config: (r.config ?? {}) as Record<string, unknown>,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
  }));

  return (
    <div>
      <AdminPageHeader
        title="Homepage sections"
        subtitle="Drag-free ordering — use the arrows to move blocks up or down"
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
      <HomepageSectionsManager sections={sections} />
    </div>
  );
}
