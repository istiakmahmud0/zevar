import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { pages } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { formatDateTime } from "@/lib/utils";
import { AdminPageHeader } from "@/components/admin/ui";
import { PagesManager, type PageRow } from "@/components/admin/pages-manager";

export const metadata: Metadata = { title: "CMS pages" };

export default async function AdminCmsPagesPage() {
  await requireAdminPage();

  const rows = await db.select().from(pages).orderBy(asc(pages.title));

  const pageRows: PageRow[] = rows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    content: p.content,
    isActive: p.isActive,
    updatedAt: formatDateTime(p.updatedAt),
  }));

  return (
    <div>
      <AdminPageHeader
        title="CMS pages"
        subtitle="Static pages served at /pages/{slug}"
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
      <PagesManager pages={pageRows} />
    </div>
  );
}
