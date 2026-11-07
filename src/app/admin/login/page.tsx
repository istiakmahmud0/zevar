import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  // Already signed in — straight to the dashboard.
  const session = await getAdminSession();
  if (session?.role === "admin") redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-900 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-serif text-4xl font-semibold tracking-[0.08em] text-cream">
            ZEV <span className="text-gold-500">ADMIN</span>
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-cream/50">
            Zevar by Zahid
          </p>
        </div>
        <div className="border border-line bg-white p-8 shadow-2xl">
          <h1 className="mb-1 font-serif text-2xl font-semibold text-ink">Sign in</h1>
          <p className="mb-6 text-sm text-muted">Manage your store, orders and content.</p>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-xs text-cream/40">
          Authorized staff only. All activity is logged.
        </p>
      </div>
    </div>
  );
}
