"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customerLogin } from "@/lib/actions/auth";
import { loginSchema } from "@/lib/validators";
import { cn } from "@/lib/utils";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setServerError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      const first = parsed.error.issues[0]?.path[0];
      if (first) document.getElementById(`login-${String(first)}`)?.focus();
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("email", email);
      formData.set("password", password);
      const res = await customerLogin(null, formData);
      if (!res.ok) {
        setServerError(res.error ?? "Could not sign you in.");
        if (res.fieldErrors) setErrors(res.fieldErrors);
        setLoading(false);
      }
      // On success the action redirects to /account — keep loading state.
    } catch {
      setServerError("Could not sign you in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4" aria-label="Sign in">
      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
          Email
        </label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((prev) => ({ ...prev, email: "" }));
          }}
          error={errors.email || undefined}
          placeholder="you@example.com"
        />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
          Password
        </label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((prev) => ({ ...prev, password: "" }));
          }}
          error={errors.password || undefined}
          placeholder="••••••••"
        />
      </div>

      <Button type="submit" className="w-full" loading={loading} disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </Button>

      <p
        role="status"
        aria-live="polite"
        className={cn("text-center text-sm", serverError ? "text-red-600" : "sr-only")}
      >
        {serverError ?? ""}
      </p>
    </form>
  );
}
