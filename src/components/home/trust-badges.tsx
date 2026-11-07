import { Headset, LockKeyhole, ShieldCheck, Truck, type LucideIcon } from "lucide-react";
import type { TrustBadge } from "@/lib/settings";

const ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  shield: ShieldCheck,
  headset: Headset,
  lock: LockKeyhole,
};

/** Four-column trust badge row from site settings. */
export function TrustBadges({ badges }: { badges: TrustBadge[] }) {
  if (badges.length === 0) return null;

  return (
    <section aria-label="Why shop with us" className="border-y border-line bg-white">
      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-4">
        {badges.slice(0, 4).map((badge, index) => {
          const Icon = badge.icon ? ICONS[badge.icon] : undefined;
          return (
            <div key={index} className="flex flex-col items-center text-center">
              {Icon && (
                <Icon className="h-7 w-7 text-gold-500" strokeWidth={1.25} aria-hidden />
              )}
              <h3 className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-ink">
                {badge.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted">{badge.subtitle}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
