"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { sendContactMessage, type ContactState } from "@/lib/actions/shop";

const INITIAL_STATE: ContactState = { ok: false, nonce: 0 };

/** Contact form backed by the sendContactMessage server action. */
export function ContactForm() {
  const [state, formAction, pending] = useActionState(sendContactMessage, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.nonce === 0) return; // no submission yet
    if (state.ok) {
      toast.success("Message sent — we will get back to you soon.");
      formRef.current?.reset();
    }
  }, [state]);

  const errors = state.errors;

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-5">
      <div>
        <label htmlFor="contact-name" className="mb-2 block text-xs uppercase tracking-[0.18em] text-ink">
          Name
        </label>
        <Input
          id="contact-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          placeholder="Your full name"
          error={errors?.name}
        />
      </div>
      <div>
        <label htmlFor="contact-phone" className="mb-2 block text-xs uppercase tracking-[0.18em] text-ink">
          Phone
        </label>
        <Input
          id="contact-phone"
          name="phone"
          type="tel"
          required
          inputMode="tel"
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          error={errors?.phone}
        />
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-2 block text-xs uppercase tracking-[0.18em] text-ink">
          Message
        </label>
        <Textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          placeholder="How can we help?"
          error={errors?.message}
        />
      </div>

      <Button type="submit" loading={pending} className="w-full sm:w-auto">
        Send Message
      </Button>

      <p role="status" aria-live="polite" className="min-h-5 text-sm">
        {state.nonce !== 0 && state.ok && (
          <span className="text-emerald-900">
            Thank you — your message has been received. We usually reply within one business day.
          </span>
        )}
      </p>
    </form>
  );
}
