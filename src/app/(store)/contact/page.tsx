import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach the Zevar by Zahid team — call, WhatsApp or send us a message. We reply Saturday to Thursday, 10am to 8pm.",
};

async function ContactContent() {
  const { general } = await getSettings();

  const rows: { icon: typeof Phone; label: string; value: string; href?: string }[] = [];
  if (general.phone) {
    rows.push({
      icon: Phone,
      label: "Call us",
      value: general.phone,
      href: `tel:${general.phone.replace(/[^\d+]/g, "")}`,
    });
  }
  if (general.whatsapp) {
    rows.push({
      icon: MessageCircle,
      label: "WhatsApp",
      value: general.whatsapp,
      href: `https://wa.me/${general.whatsapp.replace(/[^\d]/g, "")}`,
    });
  }
  if (general.email) {
    rows.push({
      icon: Mail,
      label: "Email",
      value: general.email,
      href: `mailto:${general.email}`,
    });
  }
  if (general.address) {
    rows.push({
      icon: MapPin,
      label: "Showroom",
      value: general.address,
      href: general.mapUrl || undefined,
    });
  }

  return (
    <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <div className="h-fit bg-cream p-8">
        <h2 className="font-serif text-2xl font-medium text-ink">Get in touch</h2>
        <ul className="mt-6 space-y-6">
          {rows.map((row) => (
            <li key={row.label} className="flex items-start gap-4">
              <row.icon
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900"
                strokeWidth={1.5}
                aria-hidden
              />
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-muted">{row.label}</p>
                {row.href ? (
                  <a
                    href={row.href}
                    className="link-underline mt-1 inline-block text-sm text-ink"
                    {...(row.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {row.value}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-ink">{row.value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 border-t border-line pt-5 text-xs leading-relaxed text-muted">
          Customer care hours: Saturday to Thursday, 10am – 8pm.
        </p>
      </div>

      <div className="border border-line p-8">
        <h2 className="font-serif text-2xl font-medium text-ink">Send us a message</h2>
        <p className="mt-2 text-sm text-muted">
          Questions about an order, a product, or care advice — write to us.
        </p>
        <div className="mt-6">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <div className="container-x section-y">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold-500">Contact</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">
          We would love to hear from you
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Our team is here to help with orders, products, sizing and everything in between.
        </p>
      </div>
      <Suspense fallback={null}>
        <ContactContent />
      </Suspense>
    </div>
  );
}
