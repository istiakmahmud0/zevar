import { Clock, Mail, MapPin, Navigation, Phone } from "lucide-react";
import type { GeneralSettings } from "@/lib/settings";

export interface ShowroomBannerProps {
  general: GeneralSettings;
  title?: string;
  hours?: string;
}

/**
 * Build a keyless Google Maps embed URL. Prefers the `query`/`q` param of the
 * configured map link (so the embed pins the same place as the share button);
 * falls back to the raw address for plain share links (e.g. maps.app.goo.gl).
 */
function mapEmbedSrc(mapUrl: string | undefined, address: string): string {
  if (mapUrl) {
    try {
      const parsed = new URL(mapUrl);
      const q = parsed.searchParams.get("query") ?? parsed.searchParams.get("q");
      if (q) return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
    } catch {
      // not a parseable URL — fall back to the address
    }
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
}

/** Showroom info from settings + embedded Google Map tile. */
export function ShowroomBanner({ general, title, hours }: ShowroomBannerProps) {
  return (
    <section className="section-y bg-cream" aria-label="Showroom">
      <div className="container-x grid items-stretch gap-10 lg:grid-cols-2">
        <div className="flex flex-col justify-center">
          <p className="text-xs uppercase tracking-[0.3em] text-gold-500">Showroom</p>
          <h2 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
            {title ?? "Visit the Showroom"}
          </h2>
          <ul className="mt-8 space-y-5 text-sm">
            {general.address && (
              <li className="flex items-start gap-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" strokeWidth={1.5} aria-hidden />
                <span className="text-muted">{general.address}</span>
              </li>
            )}
            {general.phone && (
              <li className="flex items-start gap-4">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" strokeWidth={1.5} aria-hidden />
                <a
                  href={`tel:${general.phone.replace(/[^\d+]/g, "")}`}
                  className="link-underline text-muted"
                >
                  {general.phone}
                </a>
              </li>
            )}
            {general.email && (
              <li className="flex items-start gap-4">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" strokeWidth={1.5} aria-hidden />
                <a href={`mailto:${general.email}`} className="link-underline text-muted">
                  {general.email}
                </a>
              </li>
            )}
            {hours && (
              <li className="flex items-start gap-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-900" strokeWidth={1.5} aria-hidden />
                <span className="text-muted">{hours}</span>
              </li>
            )}
          </ul>
        </div>
        <div className="flex min-h-[280px] flex-col border border-line bg-white">
          <iframe
            src={mapEmbedSrc(general.mapUrl, general.address)}
            title="Showroom location on Google Maps"
            className="min-h-[280px] w-full flex-1 border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          {general.mapUrl ? (
            <a
              href={general.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border-t border-line bg-emerald-900 px-5 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
            >
              <Navigation className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              Get Directions
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
