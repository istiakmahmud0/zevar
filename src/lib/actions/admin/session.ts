/**
 * Admin session guards — SERVER-ONLY module (imports next/headers via lib/auth).
 * Client-importable auth actions live in ./auth-actions ("use server").
 */
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";

/** Session shape returned to admin pages ({ sub, role, name }). */
export type AdminSession = { sub: string; role: string; name: string };

/**
 * Guard for admin pages — call at the top of every admin page component.
 * Redirects to /admin/login when there is no valid session.
 */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") redirect("/admin/login");
  return session;
}

/**
 * Guard for admin server actions / route handlers.
 * Returns the session or null (callers return a friendly error / 401).
 */
export async function assertAdminSession(): Promise<AdminSession | null> {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") return null;
  return session;
}
