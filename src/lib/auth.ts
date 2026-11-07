import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { adminUsers, customers } from "@/db/schema";
import { eq } from "drizzle-orm";

const ADMIN_COOKIE = "zevar_admin";
const CUSTOMER_COOKIE = "zevar_customer";
const SESSION_DAYS = 14;

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s);
}

async function signSession(payload: Record<string, unknown>): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

async function verifySession<T extends Record<string, unknown>>(
  token: string | undefined
): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as T;
  } catch {
    return null;
  }
}

/* ----------------------------- Admin ----------------------------- */

export async function loginAdmin(email: string, password: string) {
  const [user] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email.toLowerCase().trim()))
    .limit(1);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  const token = await signSession({ sub: String(user.id), role: "admin", name: user.name });
  const store = await cookies();
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
    path: "/",
  });
  return user;
}

export async function logoutAdmin() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function getAdminSession() {
  const store = await cookies();
  return verifySession<{ sub: string; role: string; name: string }>(
    store.get(ADMIN_COOKIE)?.value
  );
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session || session.role !== "admin") {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

/* ---------------------------- Customer ---------------------------- */

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function loginCustomer(email: string, password: string) {
  const [user] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, email.toLowerCase().trim()))
    .limit(1);
  if (!user || user.isBlocked) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  const token = await signSession({ sub: String(user.id), role: "customer", name: user.name });
  const store = await cookies();
  store.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
    path: "/",
  });
  return user;
}

export async function logoutCustomer() {
  const store = await cookies();
  store.delete(CUSTOMER_COOKIE);
}

export async function getCustomerSession() {
  const store = await cookies();
  const payload = await verifySession<{ sub: string; role: string; name: string }>(
    store.get(CUSTOMER_COOKIE)?.value
  );
  if (!payload || payload.role !== "customer") return null;
  const [user] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, Number(payload.sub)))
    .limit(1);
  return user ?? null;
}
