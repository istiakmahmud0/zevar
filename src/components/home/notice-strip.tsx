import { Headset, LockKeyhole, ShieldCheck, Truck, type LucideIcon } from "lucide-react";

export interface NoticeItem {
  icon?: string;
  title?: string;
  subtitle?: string;
}

const ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  shield: ShieldCheck,
  headset: Headset,
  lock: LockKeyhole,
};

/** Cream strip of three icon highlights with hairline dividers. */
export function NoticeStrip({ items }: { items: NoticeItem[] }) {
  const valid = items.filter((item) => item.title);
  if (valid.length === 0) return null;

  return (
    <section aria-label="Highlights" className="border-y border-line bg-cream">
      <div className="container-x grid divide-line sm:grid-cols-3 sm:divide-x">
        {valid.slice(0, 3).map((item, index) => {
          const Icon = item.icon ? ICONS[item.icon] : undefined;
          return (
            <div key={index} className="flex items-center justify-center gap-3 px-4 py-5 sm:py-6">
              {Icon && (
                <Icon className="h-5 w-5 shrink-0 text-emerald-900" strokeWidth={1.5} aria-hidden />
              )}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink">
                  {item.title}
                </p>
                {item.subtitle && <p className="mt-0.5 text-xs text-muted">{item.subtitle}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
