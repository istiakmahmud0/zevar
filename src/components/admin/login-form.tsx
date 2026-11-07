"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { adminLogin } from "@/lib/actions/admin/auth-actions";
import { EMPTY_ACTION_STATE } from "@/lib/actions/admin/types";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(adminLogin, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? (
        <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="admin@zevar.com.bd"
          className="w-full border border-line bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="w-full border border-line bg-white px-4 py-3 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 bg-emerald-900 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
