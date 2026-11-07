import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";
import { RegisterForm } from "@/components/account/register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create a Zevar by Zahid account — order faster, save addresses and keep track of your pieces.",
};

export default async function RegisterPage() {
  const session = await getCustomerSession();
  if (session) redirect("/account");

  return (
    <div className="container-x section-y">
      <div className="mx-auto max-w-md border border-line px-6 py-10 sm:px-10">
        <p className="text-center text-xs uppercase tracking-[0.25em] text-gold-500">Join us</p>
        <h1 className="mt-3 text-center font-serif text-3xl font-medium text-ink sm:text-4xl">
          Create Account
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted">
          Order faster, save addresses and keep track of your pieces.
        </p>
        <RegisterForm />
        <p className="mt-8 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/account/login" className="link-underline text-ink">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
