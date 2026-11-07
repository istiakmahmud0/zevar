"use server";

import { redirect } from "next/navigation";
import { loginAdmin, logoutAdmin } from "@/lib/auth";
import type { ActionState } from "./types";

/** Login action for /admin/login. Redirects to /admin on success. */
export async function adminLogin(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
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
