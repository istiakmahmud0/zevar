import { NewsletterForm } from "@/components/footer/newsletter-form";

export interface NewsletterSectionProps {
  title?: string;
  subtitle?: string;
}

/** Emerald newsletter band reusing the shared footer form component. */
export function NewsletterSection({ title, subtitle }: NewsletterSectionProps) {
  return (
    <section className="bg-emerald-900" aria-label="Newsletter">
      <div className="container-x flex flex-col items-center py-16 text-center lg:py-20">
        <p className="text-xs uppercase tracking-[0.3em] text-gold-300">Newsletter</p>
        <h2 className="mt-3 font-serif text-3xl font-medium text-white sm:text-4xl">
          {title ?? "Join the Zevar Circle"}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">
          {subtitle ?? "Private offers, new arrivals and styling notes — straight to your inbox."}
        </p>
        <NewsletterForm className="mt-8 flex justify-center" />
      </div>
    </section>
  );
}
