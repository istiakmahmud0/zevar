import type { ReactNode } from "react";
import type { Metadata } from "next";
import { getAdminSession } from "@/lib/auth";
import { adminLogout } from "@/lib/actions/admin/auth-actions";
import { AdminShell } from "@/components/admin/sidebar";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/**
 * Admin layout. When there is no session (i.e. the login page) children render
 * bare; protected pages call requireAdminPage() themselves and redirect to
 * /admin/login, so the shell below only wraps authenticated views.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getAdminSession();

  if (!session || session.role !== "admin") {
    return <>{children}</>;
  }

  return (
    <AdminShell adminName={session.name} logout={adminLogout}>
      {children}
    </AdminShell>
  );
}
