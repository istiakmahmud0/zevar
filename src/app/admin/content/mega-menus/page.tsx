import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  megaMenuGroups,
  megaMenuLinks,
  megaMenuPromos,
  megaMenus,
} from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader } from "@/components/admin/ui";
import { MegaMenuManager, type MenuData } from "@/components/admin/mega-menu-manager";

export const metadata: Metadata = { title: "Mega menus" };

export default async function AdminMegaMenusPage() {
  await requireAdminPage();

  const menuRows = await db
    .select()
    .from(megaMenus)
    .orderBy(asc(megaMenus.sortOrder), asc(megaMenus.id));
  const menuIds = menuRows.map((m) => m.id);

  const [groupRows, promoRows] = await Promise.all([
    menuIds.length
      ? db
          .select()
          .from(megaMenuGroups)
          .where(inArray(megaMenuGroups.menuId, menuIds))
          .orderBy(asc(megaMenuGroups.sortOrder), asc(megaMenuGroups.id))
      : Promise.resolve([]),
    menuIds.length
      ? db
          .select()
          .from(megaMenuPromos)
          .where(inArray(megaMenuPromos.menuId, menuIds))
          .orderBy(asc(megaMenuPromos.sortOrder), asc(megaMenuPromos.id))
      : Promise.resolve([]),
  ]);

  const groupIds = groupRows.map((g) => g.id);
  const linkRows = groupIds.length
    ? await db
        .select()
        .from(megaMenuLinks)
        .where(inArray(megaMenuLinks.groupId, groupIds))
        .orderBy(asc(megaMenuLinks.sortOrder), asc(megaMenuLinks.id))
    : [];

  const menus: MenuData[] = menuRows.map((m) => ({
    id: m.id,
    title: m.title,
    url: m.url,
    sortOrder: m.sortOrder,
    isActive: m.isActive,
    groups: groupRows
      .filter((g) => g.menuId === m.id)
      .map((g) => ({
        id: g.id,
        title: g.title,
        sortOrder: g.sortOrder,
        links: linkRows
          .filter((l) => l.groupId === g.id)
          .map((l) => ({
            id: l.id,
            label: l.label,
            url: l.url,
            colorHex: l.colorHex,
            sortOrder: l.sortOrder,
          })),
      })),
    promos: promoRows
      .filter((p) => p.menuId === m.id)
      .map((p) => ({
        id: p.id,
        title: p.title,
        ctaLabel: p.ctaLabel,
        url: p.url,
        image: p.image,
        sortOrder: p.sortOrder,
      })),
  }));

  return (
    <div>
      <AdminPageHeader
        title="Mega menus"
        subtitle="Header navigation — pick a menu, then manage its groups, links and promo cards"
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
      <MegaMenuManager menus={menus} />
    </div>
  );
}
