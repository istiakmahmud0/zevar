"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customerRegister } from "@/lib/actions/auth";
import { registerSchema } from "@/lib/validators";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setField(key: keyof typeof values, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setServerError(null);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      const first = parsed.error.issues[0]?.path[0];
      if (first) document.getElementById(`register-${String(first)}`)?.focus();
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("name", values.name);
      formData.set("email", values.email);
      formData.set("phone", values.phone);
      formData.set("password", values.password);
      formData.set("confirmPassword", values.confirmPassword);
      const res = await customerRegister(null, formData);
      if (!res.ok) {
        setServerError(res.error ?? "Could not create your account.");
        if (res.fieldErrors) setErrors(res.fieldErrors);
        setLoading(false);
      }
      // On success the action signs the customer in and redirects to /account.
    } catch {
      setServerError("Could not create your account right now. Please try again.");
      setLoading(false);
    }
  }

  const fields: {
    key: keyof typeof values;
    label: string;
    type?: string;
    autoComplete: string;
    placeholder?: string;
    hint?: string;
  }[] = [
    { key: "name", label: "Full name", autoComplete: "name", placeholder: "Zahid Hasan" },
    { key: "email", label: "Email", type: "email", autoComplete: "email", placeholder: "you@example.com" },
    {
      key: "phone",
      label: "Phone (optional)",
      type: "tel",
      autoComplete: "tel",
      placeholder: "01XXXXXXXXX",
    },
    { key: "password", label: "Password", type: "password", autoComplete: "new-password", placeholder: "At least 8 characters" },
    { key: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password", placeholder: "Repeat your password" },
  ];

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4" aria-label="Create an account">
      {fields.map((field) => (
        <div key={field.key}>
          <label
            htmlFor={`register-${field.key}`}
            className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted"
          >
            {field.label}
          </label>
          <Input
            id={`register-${field.key}`}
            name={field.key}
            type={field.type ?? "text"}
            inputMode={field.key === "phone" ? "tel" : undefined}
            autoComplete={field.autoComplete}
            required={field.key !== "phone"}
            value={values[field.key]}
            onChange={(e) => setField(field.key, e.target.value)}
            error={errors[field.key] || undefined}
            placeholder={field.placeholder}
          />
        </div>
      ))}

      <Button type="submit" className="w-full" loading={loading} disabled={loading}>
        {loading ? "Creating account…" : "Create account"}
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
