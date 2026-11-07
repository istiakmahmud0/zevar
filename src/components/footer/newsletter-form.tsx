"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { toast } from "sonner";
import { subscribeNewsletter, type NewsletterState } from "@/lib/actions/shop";
import { cn } from "@/lib/utils";

const INITIAL_STATE: NewsletterState = { ok: false, nonce: 0 };

const ERROR_MESSAGES: Record<NonNullable<NewsletterState["error"]>, string> = {
  invalid: "Please enter a valid email address.",
  duplicate: "You are already on the list.",
  unknown: "Something went wrong — please try again.",
};

/**
 * Newsletter signup for the emerald footer/homepage band.
 * Shared by the footer band and the homepage newsletter section.
 */
export function NewsletterForm({ className }: { className?: string }) {
  const [state, formAction, pending] = useActionState(subscribeNewsletter, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (state.nonce === 0) return; // no submission yet
    if (state.ok) {
      toast.success("Welcome to the Zevar Circle");
      formRef.current?.reset();
    } else if (state.error) {
      toast.error(ERROR_MESSAGES[state.error]);
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} noValidate className={cn("w-full", className)}>
      <div className="flex w-full max-w-md">
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <input
          id={inputId}
          name="email"
          type="email"
          required
          placeholder="Your email address"
          className="w-full border border-white/25 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-gold-300 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 bg-gold-500 px-5 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-gold-300 disabled:opacity-60"
        >
          {pending ? "Joining…" : "Subscribe"}
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-5 text-xs">
        {state.nonce === 0 ? (
          <span className="text-white/50">
            Early access to new arrivals and private offers. No spam.
          </span>
        ) : state.ok ? (
          <span className="text-gold-300">Thank you — you are in the Circle.</span>
        ) : state.error ? (
          <span className="text-red-300">{ERROR_MESSAGES[state.error]}</span>
        ) : null}
      </p>
    </form>
  );
}
