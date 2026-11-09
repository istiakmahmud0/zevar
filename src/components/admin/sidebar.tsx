"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FolderTree,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  Package,
  Palette,
  Settings,
  ShoppingBag,
  Store,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/collections", label: "Collections", icon: Layers },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/newsletter", label: "Newsletter", icon: Mail },
  { href: "/admin/content", label: "Content", icon: Palette },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/docs", label: "Docs", icon: BookOpen },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 border-l-2 px-3 py-2.5 text-[13px] tracking-wide transition-colors",
              active
                ? "border-gold-500 bg-white/10 text-gold-300"
                : "border-transparent text-cream/80 hover:border-gold-500/60 hover:bg-white/5 hover:text-gold-300"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ adminName, logout }: { adminName: string; logout: () => Promise<void> }) {
  return (
    <div className="flex h-full flex-col bg-emerald-900">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/admin" className="block" aria-label="ZEV ADMIN home">
          <span className="font-serif text-2xl font-semibold tracking-[0.08em] text-cream">
            ZEV <span className="text-gold-500">ADMIN</span>
          </span>
          <span className="mt-0.5 block text-[10px] uppercase tracking-[0.28em] text-cream/50">
            Zevar by Zahid
          </span>
        </Link>
      </div>
      <NavLinks />
      <div className="border-t border-white/10 px-5 py-4 text-[11px] uppercase tracking-[0.18em] text-cream/50">
        Signed in as
        <span className="mt-0.5 block truncate text-xs normal-case tracking-normal text-cream/80">
          {adminName}
        </span>
      </div>
      <form action={logout} className="px-3 pb-4">
        <button
          type="submit"
          className="flex w-full items-center gap-3 border border-white/15 px-3 py-2.5 text-[12px] tracking-wide text-cream/80 transition-colors hover:border-gold-500 hover:text-gold-300"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Log out
        </button>
      </form>
    </div>
  );
}

/**
 * Admin application shell: desktop fixed sidebar, mobile drawer + topbar.
 * `logout` is a server action reference passed from the server layout.
 */
export function AdminShell({
  adminName,
  logout,
  children,
}: {
  adminName: string;
  logout: () => Promise<void>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-cream/40">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block print:hidden">
        <SidebarBody adminName={adminName} logout={logout} />
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <SidebarBody adminName={adminName} logout={logout} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute -right-11 top-3 flex h-9 w-9 items-center justify-center border border-white/20 bg-emerald-900 text-cream"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}

      {/* Topbar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/95 backdrop-blur px-4 py-3 lg:pl-[17.5rem] print:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex h-9 w-9 items-center justify-center border border-line text-ink lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden />
        </button>
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted">Store Management</p>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs tracking-wide text-muted transition-colors hover:text-emerald-900"
          >
            <Store className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">View Store</span>
          </a>
          <span className="hidden text-sm text-ink sm:inline" aria-label="Signed in admin">
            {adminName}
          </span>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6 lg:pl-[17.5rem] lg:pr-8 lg:py-8 print:p-0">{children}</main>
    </div>
  );
}
