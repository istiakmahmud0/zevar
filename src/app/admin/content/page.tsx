import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GalleryVerticalEnd, Home, Megaphone, NotebookText, PanelTop } from "lucide-react";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Content" };

const LINKS = [
  {
    href: "/admin/content/homepage",
    title: "Homepage sections",
    description: "Order, show/hide and configure every block on the homepage — tabbed carousels, promo banners, notices.",
    icon: Home,
  },
  {
    href: "/admin/content/hero",
    title: "Hero slides",
    description: "The full-width slideshow at the top of the homepage — images, headings and CTAs.",
    icon: PanelTop,
  },
  {
    href: "/admin/content/mega-menus",
    title: "Mega menus",
    description: "Header navigation dropdowns — groups, links, color swatches and promo cards.",
    icon: GalleryVerticalEnd,
  },
  {
    href: "/admin/content/announcement",
    title: "Announcement bar",
    description: "The rotating message strip above the header.",
    icon: Megaphone,
  },
  {
    href: "/admin/content/pages",
    title: "CMS pages",
    description: "Static pages — About, Contact, Privacy policy, Terms & conditions.",
    icon: NotebookText,
  },
];

export default async function AdminContentHubPage() {
  await requireAdminPage();

  return (
    <div>
      <AdminPageHeader title="Content" subtitle="Everything the storefront displays that isn’t products or orders" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LINKS.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col border border-line bg-white p-6 transition-colors hover:border-emerald-900"
          >
            <Icon className="h-6 w-6 text-emerald-900" aria-hidden />
            <h2 className="mt-4 font-serif text-xl font-semibold text-ink">{title}</h2>
            <p className="mt-2 flex-1 text-sm text-muted">{description}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-emerald-900">
              Manage
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
