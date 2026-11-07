"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/lib/actions/admin/types";

/** Pure switch control for use inside client forms. */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center border transition-colors disabled:opacity-50",
        checked ? "border-emerald-900 bg-emerald-900" : "border-line bg-cream"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 h-4.5 w-4.5 bg-white shadow-sm transition-transform",
          checked ? "translate-x-[1.4rem]" : "translate-x-0.5"
        )}
        style={{ height: "1.125rem", width: "1.125rem" }}
      />
    </button>
  );
}

/** Switch bound directly to a server action — for use in server-rendered tables. */
export function RowToggle({
  id,
  value,
  action,
  label,
}: {
  id: number;
  value: boolean;
  action: (id: number, next: boolean) => Promise<ActionState>;
  label: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await action(id, !value);
          if (res?.error) toast.error(res.error);
        })
      }
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center border transition-colors disabled:opacity-50",
        value ? "border-emerald-900 bg-emerald-900" : "border-line bg-cream"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 bg-white shadow-sm transition-transform",
          value ? "translate-x-[1.4rem]" : "translate-x-0.5"
        )}
        style={{ height: "1.125rem", width: "1.125rem" }}
      />
    </button>
  );
}

/** Checkbox bound to a server action for toggling customer blocked state etc. */
export function RowBlockToggle({
  id,
  blocked,
  action,
}: {
  id: number;
  blocked: boolean;
  action: (id: number, next: boolean) => Promise<ActionState>;
}) {
  return (
    <RowToggle id={id} value={!blocked} action={action} label={blocked ? "Unblock customer" : "Block customer"} />
  );
}
