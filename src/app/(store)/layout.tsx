import { Suspense } from "react";
import type { ReactNode } from "react";
import { getCategoryTree, getMegaMenu } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { Footer } from "@/components/footer/footer";
import { AnnouncementBar } from "@/components/header/announcement-bar";
import { CartDrawer } from "@/components/header/cart-drawer";
import { Header } from "@/components/header/header";

/** Await a promise, falling back gracefully when the DB is unreachable. */
async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

async function AnnouncementSlot() {
  const settings = await getSettings(); // falls back to defaults on DB errors
  return <AnnouncementBar announcement={settings.announcement} />;
}

async function HeaderSlot() {
  const [menu, categories] = await Promise.all([
    safe(getMegaMenu(), []),
    safe(getCategoryTree(), []),
  ]);
  return <Header menu={menu} categories={categories} />;
}

async function FooterSlot() {
  const settings = await getSettings();
  return <Footer settings={settings} />;
}

async function CartDrawerSlot() {
  const settings = await getSettings();
  return <CartDrawer freeShippingOver={settings.shipping.freeShippingOver} />;
}

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:px-5 focus:py-3 focus:text-xs focus:font-medium focus:uppercase focus:tracking-[0.18em] focus:text-ink focus:shadow-lg"
      >
        Skip to content
      </a>

      <Suspense fallback={<div className="h-9 bg-emerald-900" />}>
        <AnnouncementSlot />
      </Suspense>

      <Suspense fallback={<div className="h-20 border-b border-line bg-white" />}>
        <HeaderSlot />
      </Suspense>

      <main id="main-content" className="flex flex-1 flex-col">
        {children}
      </main>

      <Suspense fallback={<div className="h-80 bg-emerald-900" />}>
        <FooterSlot />
      </Suspense>

      <Suspense fallback={null}>
        <CartDrawerSlot />
      </Suspense>
    </>
  );
}
