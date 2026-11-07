import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { GeneralSettings } from "@/lib/settings";

export interface ShowroomBannerProps {
  general: GeneralSettings;
  title?: string;
  hours?: string;
}

/** Showroom info from settings + cream map placeholder tile. */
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
        <div className="flex min-h-[280px] flex-col items-center justify-center border border-line bg-white">
          <MapPin className="h-8 w-8 text-gold-500" strokeWidth={1} aria-hidden />
          <p className="mt-4 text-xs uppercase tracking-[0.22em] text-muted">Map coming soon</p>
        </div>
      </div>
    </section>
  );
}
