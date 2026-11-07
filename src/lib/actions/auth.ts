"use server";

import { and, desc, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { customerAddresses, customers } from "@/db/schema";
import { getCustomerSession, hashPassword, loginCustomer, logoutCustomer } from "@/lib/auth";
import { addressSchema, loginSchema, registerSchema } from "@/lib/validators";

export interface AuthFormState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/* --------------------------- Customer auth --------------------------- */

export async function customerLogin(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }

  let user = null;
  try {
    user = await loginCustomer(parsed.data.email, parsed.data.password);
  } catch (error) {
    console.error("[customerLogin] failed:", error);
    return { ok: false, error: "Could not sign you in right now. Please try again." };
  }

  if (!user) {
    return { ok: false, error: "Invalid email or password." };
  }
  redirect("/account");
}

export async function customerRegister(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  const email = parsed.data.email.toLowerCase().trim();

  try {
    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.email, email))
      .limit(1);
    if (existing) {
      return {
        ok: false,
        error: "An account with this email already exists.",
        fieldErrors: { email: "An account with this email already exists" },
      };
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await db.insert(customers).values({
      name: parsed.data.name,
      email,
      phone: parsed.data.phone ? parsed.data.phone : null,
      passwordHash,
    });

    // Auto sign-in after registration.
    const session = await loginCustomer(email, parsed.data.password);
    if (!session) redirect("/account/login");
  } catch (error) {
    console.error("[customerRegister] failed:", error);
    return { ok: false, error: "Could not create your account right now. Please try again." };
  }

  redirect("/account");
}

export async function customerLogout(): Promise<void> {
  await logoutCustomer();
  redirect("/");
}

/* --------------------------- Address book --------------------------- */

function addressFieldsOf(formData: FormData) {
  return {
    label: String(formData.get("label") ?? ""),
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    division: String(formData.get("division") ?? ""),
    district: String(formData.get("district") ?? ""),
    addressLine: String(formData.get("addressLine") ?? ""),
    postcode: String(formData.get("postcode") ?? ""),
  };
}

async function requireCustomer(): Promise<
  { ok: true; customerId: number } | { ok: false; state: AuthFormState }
> {
  const session = await getCustomerSession();
  if (!session) {
    return {
      ok: false,
      state: { ok: false, error: "Please sign in to manage your addresses." },
    };
  }
  return { ok: true, customerId: session.id };
}

export async function createAddress(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const auth = await requireCustomer();
  if (!auth.ok) return auth.state;

  const parsed = addressSchema.safeParse(addressFieldsOf(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  const wantDefault = formData.get("isDefault") === "on";

  try {
    const existing = await db
      .select({ id: customerAddresses.id })
      .from(customerAddresses)
      .where(eq(customerAddresses.customerId, auth.customerId));
    // First address is always the default.
    const makeDefault = wantDefault || existing.length === 0;

    if (makeDefault) {
      await db
        .update(customerAddresses)
        .set({ isDefault: false })
        .where(eq(customerAddresses.customerId, auth.customerId));
    }
    await db.insert(customerAddresses).values({
      customerId: auth.customerId,
      ...parsed.data,
      postcode: parsed.data.postcode ? parsed.data.postcode : null,
      isDefault: makeDefault,
    });
  } catch (error) {
    console.error("[createAddress] failed:", error);
    return { ok: false, error: "Could not save the address. Please try again." };
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true };
}

export async function updateAddress(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const auth = await requireCustomer();
  if (!auth.ok) return auth.state;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "Unknown address." };
  }

  const parsed = addressSchema.safeParse(addressFieldsOf(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: fieldErrorsOf(parsed.error),
    };
  }
  const wantDefault = formData.get("isDefault") === "on";

  try {
    const [existing] = await db
      .select()
      .from(customerAddresses)
      .where(
        and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, auth.customerId))
      )
      .limit(1);
    if (!existing) return { ok: false, error: "Address not found." };

    if (wantDefault && !existing.isDefault) {
      await db
        .update(customerAddresses)
        .set({ isDefault: false })
        .where(eq(customerAddresses.customerId, auth.customerId));
    }
    await db
      .update(customerAddresses)
      .set({
        ...parsed.data,
        postcode: parsed.data.postcode ? parsed.data.postcode : null,
        isDefault: wantDefault,
      })
      .where(
        and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, auth.customerId))
      );
  } catch (error) {
    console.error("[updateAddress] failed:", error);
    return { ok: false, error: "Could not update the address. Please try again." };
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true };
}

export async function deleteAddress(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const auth = await requireCustomer();
  if (!auth.ok) return auth.state;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "Unknown address." };
  }

  try {
    const [deleted] = await db
      .delete(customerAddresses)
      .where(
        and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, auth.customerId))
      )
      .returning({ isDefault: customerAddresses.isDefault });

    // Promote the most recent remaining address when the default is removed.
    if (deleted?.isDefault) {
      const [next] = await db
        .select({ id: customerAddresses.id })
        .from(customerAddresses)
        .where(eq(customerAddresses.customerId, auth.customerId))
        .orderBy(desc(customerAddresses.createdAt))
        .limit(1);
      if (next) {
        await db
          .update(customerAddresses)
          .set({ isDefault: true })
          .where(eq(customerAddresses.id, next.id));
      }
    }
  } catch (error) {
    console.error("[deleteAddress] failed:", error);
    return { ok: false, error: "Could not delete the address. Please try again." };
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true };
}

export async function setDefaultAddress(
  _prev: AuthFormState | null,
  formData: FormData
): Promise<AuthFormState> {
  const auth = await requireCustomer();
  if (!auth.ok) return auth.state;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "Unknown address." };
  }

  try {
    const [target] = await db
      .select({ id: customerAddresses.id })
      .from(customerAddresses)
      .where(
        and(eq(customerAddresses.id, id), eq(customerAddresses.customerId, auth.customerId))
      )
      .limit(1);
    if (!target) return { ok: false, error: "Address not found." };

    await db
      .update(customerAddresses)
      .set({ isDefault: false })
      .where(
        and(
          eq(customerAddresses.customerId, auth.customerId),
          ne(customerAddresses.id, target.id)
        )
      );
    await db
      .update(customerAddresses)
      .set({ isDefault: true })
      .where(eq(customerAddresses.id, target.id));
  } catch (error) {
    console.error("[setDefaultAddress] failed:", error);
    return { ok: false, error: "Could not set the default address. Please try again." };
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true };
}
