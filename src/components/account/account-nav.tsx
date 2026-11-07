"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LayoutGrid, LogOut, MapPin, Package } from "lucide-react";
import { customerLogout } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/account", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/account#orders", label: "Orders", icon: Package, exact: false },
  { href: "/account/addresses", label: "Addresses", icon: MapPin, exact: false },
  { href: "/wishlist", label: "Wishlist", icon: Heart, exact: false },
];

export function AccountNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className={className}>
      <ul className="space-y-1">
        {ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href.split("#")[0];
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "border-gold-500 font-medium text-ink"
                    : "border-transparent text-muted hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <form action={customerLogout} className="mt-4 border-t border-line pt-4">
        <button
          type="submit"
          className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-muted transition-colors hover:text-ink"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out
        </button>
      </form>
    </nav>
  );
}
