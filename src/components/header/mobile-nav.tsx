"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  Heart,
  Search,
  ShoppingBag,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import type { MegaMenuData } from "@/lib/queries";
import { useCart } from "@/components/store/cart-store";
import { cn } from "@/lib/utils";
import type { TopCategory } from "./header";
import { useDialog, usePresence } from "./use-dialog";

export interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  menu: MegaMenuData;
  categories: TopCategory[];
}

/** Left drawer with the full expandable menu tree + account/wishlist/cart. */
export function MobileNav({ open, onClose, onOpenSearch, menu, categories }: MobileNavProps) {
  const { mounted, visible } = usePresence(open, 300);
  const panelRef = useDialog(open, onClose);
  const pathname = usePathname();
  const openCart = useCart((s) => s.open);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // close automatically after route changes
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run on navigation
  }, [pathname]);

  if (!mounted) return null;

  return (
    <div
      className={cn("fixed inset-0 z-[70]", visible ? "" : "pointer-events-none")}
      role="presentation"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClose}
        className={cn(
          "absolute inset-0 h-full w-full cursor-default bg-ink/40 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn(
          "absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-white shadow-xl transition-transform duration-300",
          visible ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <Link
            href="/"
            onClick={onClose}
            className="font-serif text-lg tracking-[0.3em] text-ink"
          >
            ZEVAR
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 text-ink transition-colors hover:text-emerald-900"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <button
            type="button"
            onClick={onOpenSearch}
            className="mb-4 flex w-full items-center gap-3 border border-line px-4 py-3 text-sm text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <Search className="h-4 w-4" aria-hidden />
            Search products
          </button>

          <nav aria-label="Mobile menu" className="divide-y divide-line border-y border-line">
            <Link
              href="/collections/all"
              onClick={onClose}
              className="block py-3.5 text-[13px] uppercase tracking-[0.18em] text-ink"
            >
              Shop All
            </Link>

            {menu.length > 0
              ? menu.map((item) => {
                  const itemId = `menu-${item.id}`;
                  const isExpanded = expandedId === itemId;
                  const links = item.groups.flatMap((group) => group.links);
                  if (links.length === 0) {
                    return (
                      <Link
                        key={itemId}
                        href={item.url}
                        onClick={onClose}
                        className="block py-3.5 text-[13px] uppercase tracking-[0.18em] text-ink"
                      >
                        {item.title}
                      </Link>
                    );
                  }
                  return (
                    <div key={itemId}>
                      <div className="flex items-center justify-between">
                        <Link
                          href={item.url}
                          onClick={onClose}
                          className="py-3.5 text-[13px] uppercase tracking-[0.18em] text-ink"
                        >
                          {item.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : itemId)}
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${item.title}`}
                          className="p-2.5 text-ink"
                        >
                          <ChevronDown
                            className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-180")}
                            aria-hidden
                          />
                        </button>
                      </div>
                      {isExpanded && (
                        <ul className="pb-3">
                          {item.groups.map((group) => (
                            <li key={group.id} className="mb-2">
                              <p className="mb-1 text-[10px] uppercase tracking-[0.22em] text-gold-500">
                                {group.title}
                              </p>
                              <ul>
                                {group.links.map((link) => (
                                  <li key={link.id}>
                                    <Link
                                      href={link.url}
                                      onClick={onClose}
                                      className="block py-1.5 text-sm text-muted transition-colors hover:text-ink"
                                    >
                                      {link.label}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })
              : categories.map((category) => {
                  const itemId = `cat-${category.id}`;
                  const isExpanded = expandedId === itemId;
                  return (
                    <div key={itemId}>
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/collections/${category.slug}`}
                          onClick={onClose}
                          className="py-3.5 text-[13px] uppercase tracking-[0.18em] text-ink"
                        >
                          {category.name}
                        </Link>
                        {category.children.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : itemId)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? "Collapse" : "Expand"} ${category.name}`}
                            className="p-2.5 text-ink"
                          >
                            <ChevronDown
                              className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-180")}
                              aria-hidden
                            />
                          </button>
                        )}
                      </div>
                      {isExpanded && (
                        <ul className="pb-3">
                          {category.children.map((child) => (
                            <li key={child.id}>
                              <Link
                                href={`/collections/${child.slug}`}
                                onClick={onClose}
                                className="block py-1.5 text-sm text-muted transition-colors hover:text-ink"
                              >
                                {child.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}

            <Link
              href="/contact"
              onClick={onClose}
              className="block py-3.5 text-[13px] uppercase tracking-[0.18em] text-ink"
            >
              Contact
            </Link>
          </nav>
        </div>

        <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
          <MobileUtilLink href="/account" label="Account" icon={User} onClick={onClose} />
          <MobileUtilLink href="/wishlist" label="Wishlist" icon={Heart} onClick={onClose} />
          <button
            type="button"
            onClick={() => {
              onClose();
              openCart();
            }}
            className="flex flex-col items-center gap-1 py-3 text-muted transition-colors hover:text-ink"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden />
            <span className="text-[10px] uppercase tracking-[0.18em]">Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileUtilLink({
  href,
  label,
  icon: Icon,
  onClick,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex flex-col items-center gap-1 py-3 text-muted transition-colors hover:text-ink"
    >
      <Icon className="h-5 w-5" aria-hidden />
      <span className="text-[10px] uppercase tracking-[0.18em]">{label}</span>
    </Link>
  );
}
