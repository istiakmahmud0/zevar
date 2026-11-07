import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";
import { LoginForm } from "@/components/account/login-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Zevar by Zahid account to track orders and check out faster.",
};

export default async function LoginPage() {
  const session = await getCustomerSession();
  if (session) redirect("/account");

  return (
    <div className="container-x section-y">
      <div className="mx-auto max-w-md border border-line px-6 py-10 sm:px-10">
        <p className="text-center text-xs uppercase tracking-[0.25em] text-gold-500">
          Welcome back
        </p>
        <h1 className="mt-3 text-center font-serif text-3xl font-medium text-ink sm:text-4xl">
          Sign In
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted">
          Track orders, save addresses and check out faster.
        </p>
        <LoginForm />
        <p className="mt-8 text-center text-sm text-muted">
          New to Zevar?{" "}
          <Link href="/account/register" className="link-underline text-ink">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
