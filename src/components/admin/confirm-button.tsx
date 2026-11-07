"use client";

import { useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/lib/actions/admin/types";

/**
 * Button that asks for confirmation (window.confirm) before running a
 * destructive server action (called with the row id); errors are toasted.
 * Accepts the server-action reference itself so it works from both server
 * and client parents.
 */
export function ConfirmButton({
  id,
  action,
  confirm,
  children,
  className,
  ariaLabel,
  title,
}: {
  id: number;
  action: (id: number) => Promise<ActionState | void>;
  confirm: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  title?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={title ?? ariaLabel}
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirm)) return;
        startTransition(async () => {
          const res = await action(id);
          if (res?.error) toast.error(res.error);
          else if (res?.success) toast.success(res.success);
        });
      }}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 border border-line bg-white px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-red-600 hover:text-red-600 disabled:opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}
