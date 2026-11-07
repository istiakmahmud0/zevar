import type { ReactNode } from "react";
import { getCustomerSession } from "@/lib/auth";
import { AccountNav } from "@/components/account/account-nav";

/**
 * Account shell: signed-in customers get the sidebar nav; anonymous visitors
 * (on /account/login and /account/register) see the plain page.
 */
export default async function AccountLayout({ children }: { children: ReactNode }) {
  const customer = await getCustomerSession();

  if (!customer) {
    return <>{children}</>;
  }

  const firstName = customer.name.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="container-x section-y">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-500">My account</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
          Hello{firstName ? `, ${firstName}` : ""}
        </h1>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
        <AccountNav className="lg:sticky lg:top-28 lg:self-start" />
        <div>{children}</div>
      </div>
    </div>
  );
}
