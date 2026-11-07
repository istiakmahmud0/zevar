/**
 * Admin session helpers + auth actions.
 * No top-level "use server" so non-action helpers (requireAdminPage) can be
 * exported alongside inline server actions (adminLogin / adminLogout).
 */
import { redirect } from "next/navigation";
import { loginAdmin, logoutAdmin, getAdminSession } from "@/lib/auth";
import type { ActionState } from "./types";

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

/** Login action for /admin/login. Redirects to /admin on success. */
export async function adminLogin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Enter your email and password." };
  }
  const user = await loginAdmin(email, password);
  if (!user) {
    return { error: "Invalid email or password." };
  }
  redirect("/admin");
}

/** Logout action — clears the admin cookie and returns to the login screen. */
export async function adminLogout(): Promise<void> {
  "use server";
  await logoutAdmin();
  redirect("/admin/login");
}
