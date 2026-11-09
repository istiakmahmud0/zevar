"use client";

import { useState, useTransition } from "react";
import { Info, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveSettingsGroup, type SettingsGroupKey } from "@/lib/actions/admin/settings";
import {
  TRUST_BADGE_ICONS,
  type FooterPayload,
  type GeneralPayload,
  type PaymentPayload,
  type ShippingPayload,
  type TrustBadgesPayload,
} from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { Toggle } from "@/components/admin/toggle";
import { FormGrid, FormRow } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

const TABS = ["General", "Shipping", "Payment", "Trust badges", "Footer"] as const;
type Tab = (typeof TABS)[number];

export function SettingsForm({
  general,
  shipping,
  payment,
  trustBadges,
  footer,
}: {
  general: GeneralPayload;
  shipping: ShippingPayload;
  payment: PaymentPayload;
  trustBadges: TrustBadgesPayload;
  footer: FooterPayload;
}) {
  const [tab, setTab] = useState<Tab>("General");

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-1 border-b border-line" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
              tab === t ? "border-emerald-900 text-emerald-900" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "General" ? <GeneralTab initial={general} /> : null}
      {tab === "Shipping" ? <ShippingTab initial={shipping} /> : null}
      {tab === "Payment" ? <PaymentTab initial={payment} /> : null}
      {tab === "Trust badges" ? <TrustBadgesTab initial={trustBadges} /> : null}
      {tab === "Footer" ? <FooterTab initial={footer} /> : null}
    </div>
  );
}

/* ------------------------------ shared ------------------------------ */

function SaveBar({
  pending,
  onSave,
  label = "Save settings",
}: {
  pending: boolean;
  onSave: () => void;
  label?: string;
}) {
  return (
    <div className="mt-6 flex items-center justify-end border-t border-line pt-4">
      <button
        type="button"
        onClick={onSave}
        disabled={pending}
        className="inline-flex items-center gap-2 bg-emerald-900 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
        {pending ? "Saving…" : label}
      </button>
    </div>
  );
}

function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {error}
    </p>
  );
}

function useSaver() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function save(key: SettingsGroupKey, payload: unknown, success?: string) {
    setError(null);
    startTransition(async () => {
      const res = await saveSettingsGroup(key, payload);
      if (res?.error) setError(res.error);
      else toast.success(success ?? res?.success ?? "Settings saved.");
    });
  }
  return { pending, error, save, setError };
}

/* ------------------------------ General ------------------------------ */

function GeneralTab({ initial }: { initial: GeneralPayload }) {
  const { pending, error, save } = useSaver();
  const [storeName, setStoreName] = useState(initial.storeName);
  const [tagline, setTagline] = useState(initial.tagline);
  const [logoText, setLogoText] = useState(initial.logoText);
  const [logoImage, setLogoImage] = useState<string[]>(initial.logoImage ? [initial.logoImage] : []);
  const [phone, setPhone] = useState(initial.phone);
  const [email, setEmail] = useState(initial.email);
  const [address, setAddress] = useState(initial.address);
  const [mapUrl, setMapUrl] = useState(initial.mapUrl);
  const [facebook, setFacebook] = useState(initial.facebook);
  const [instagram, setInstagram] = useState(initial.instagram);
  const [tiktok, setTiktok] = useState(initial.tiktok);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);

  return (
    <div className="max-w-3xl">
      <ErrorNote error={error} />
      <FormGrid>
        <FormRow label="Store name" required>
          <input className={inputCls} value={storeName} onChange={(e) => setStoreName(e.target.value)} />
        </FormRow>
        <FormRow label="Tagline">
          <input className={inputCls} value={tagline} onChange={(e) => setTagline(e.target.value)} />
        </FormRow>
        <FormRow label="Logo text" hint="Wordmark used when no logo image is set.">
          <input className={inputCls} value={logoText} onChange={(e) => setLogoText(e.target.value)} />
        </FormRow>
        <FormRow label="Phone">
          <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </FormRow>
        <FormRow label="Email">
          <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormRow>
        <FormRow label="WhatsApp number" hint="Include country code, e.g. 8801700000000">
          <input className={inputCls} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        </FormRow>
        <FormRow label="Facebook URL">
          <input className={inputCls} value={facebook} onChange={(e) => setFacebook(e.target.value)} />
        </FormRow>
        <FormRow label="Instagram URL">
          <input className={inputCls} value={instagram} onChange={(e) => setInstagram(e.target.value)} />
        </FormRow>
        <FormRow label="TikTok URL">
          <input className={inputCls} value={tiktok} onChange={(e) => setTiktok(e.target.value)} />
        </FormRow>
        <FormRow label="Address" className="sm:col-span-2">
          <input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} />
        </FormRow>
        <FormRow
          label="Google Map link"
          className="sm:col-span-2"
          hint="Shown as the showroom map + “Get Directions” button. Paste a Google Maps share link, or leave default."
        >
          <input className={inputCls} value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} />
        </FormRow>
      </FormGrid>

      <div className="mt-4">
        <ImageUploader
          value={logoImage}
          onChange={setLogoImage}
          label="Logo image (optional)"
          max={1}
          aspect="aspect-[3/1]"
          hint="Replaces the text wordmark in the header when set."
        />
      </div>

      <SaveBar
        pending={pending}
        onSave={() =>
          save("general", {
            storeName,
            tagline,
            logoText,
            logoImage: logoImage[0] ?? null,
            phone,
            email,
            address,
            mapUrl,
            facebook,
            instagram,
            tiktok,
            whatsapp,
          })
        }
      />
    </div>
  );
}

/* ------------------------------ Shipping ------------------------------ */

function ShippingTab({ initial }: { initial: ShippingPayload }) {
  const { pending, error, save } = useSaver();
  const [insideDhaka, setInsideDhaka] = useState(String(initial.insideDhaka));
  const [outsideDhaka, setOutsideDhaka] = useState(String(initial.outsideDhaka));
  const [freeEnabled, setFreeEnabled] = useState(initial.freeShippingOver != null);
  const [freeOver, setFreeOver] = useState(String(initial.freeShippingOver ?? 4999));
  const [noteInside, setNoteInside] = useState(initial.deliveryNoteInside);
  const [noteOutside, setNoteOutside] = useState(initial.deliveryNoteOutside);

  return (
    <div className="max-w-2xl">
      <ErrorNote error={error} />
      <FormGrid>
        <FormRow label="Inside Dhaka (৳)" required hint="Whole taka.">
          <input className={inputCls} type="number" min={0} value={insideDhaka} onChange={(e) => setInsideDhaka(e.target.value)} />
        </FormRow>
        <FormRow label="Outside Dhaka (৳)" required hint="Whole taka.">
          <input className={inputCls} type="number" min={0} value={outsideDhaka} onChange={(e) => setOutsideDhaka(e.target.value)} />
        </FormRow>
      </FormGrid>

      <div className="mt-4 border border-line bg-cream/40 px-4 py-3">
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink">Free shipping over a threshold</span>
          <Toggle checked={freeEnabled} onChange={setFreeEnabled} label="Enable free shipping threshold" />
        </label>
        {freeEnabled ? (
          <div className="mt-3 max-w-48">
            <FormRow label="Free over (৳)" required>
              <input className={inputCls} type="number" min={0} value={freeOver} onChange={(e) => setFreeOver(e.target.value)} />
            </FormRow>
          </div>
        ) : null}
      </div>

      <div className="mt-4 space-y-4">
        <FormRow label="Delivery note — inside Dhaka">
          <input className={inputCls} value={noteInside} onChange={(e) => setNoteInside(e.target.value)} placeholder="e.g. Delivered within 1–2 working days" />
        </FormRow>
        <FormRow label="Delivery note — outside Dhaka">
          <input className={inputCls} value={noteOutside} onChange={(e) => setNoteOutside(e.target.value)} placeholder="e.g. Delivered within 2–4 working days" />
        </FormRow>
      </div>

      <SaveBar
        pending={pending}
        onSave={() =>
          save("shipping", {
            insideDhaka: Number(insideDhaka || 0),
            outsideDhaka: Number(outsideDhaka || 0),
            freeShippingOver: freeEnabled ? Number(freeOver || 0) : null,
            deliveryNoteInside: noteInside,
            deliveryNoteOutside: noteOutside,
          })
        }
      />
    </div>
  );
}

/* ------------------------------ Payment ------------------------------ */

function PaymentTab({ initial }: { initial: PaymentPayload }) {
  const { pending, error, save } = useSaver();
  const [cod, setCod] = useState(initial.cod);
  const [bkash, setBkash] = useState(initial.bkash);
  const [nagad, setNagad] = useState(initial.nagad);

  return (
    <div className="max-w-3xl space-y-6">
      <ErrorNote error={error} />

      <div className="border border-line bg-white p-5">
        <h3 className="text-sm font-semibold text-ink">Cash on delivery</h3>
        <div className="mt-3 space-y-3">
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted">Enabled at checkout</span>
            <Toggle checked={cod.enabled} onChange={(v) => setCod({ ...cod, enabled: v })} label="Enable COD" />
          </label>
          <FormRow label="Customer-facing note">
            <input className={inputCls} value={cod.note} onChange={(e) => setCod({ ...cod, note: e.target.value })} />
          </FormRow>
        </div>
      </div>

      {(
        [
          ["bKash", bkash, setBkash],
          ["Nagad", nagad, setNagad],
        ] as const
      ).map(([label, channel, setChannel]) => (
        <div key={label} className="border border-line bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">{label}</h3>
            <Toggle
              checked={channel.enabled}
              onChange={(v) => setChannel({ ...channel, enabled: v })}
              label={`Enable ${label}`}
            />
          </div>
          {channel.enabled ? (
            <div className="mt-3 space-y-3">
              <FormGrid>
                <FormRow label="Mode" hint="Manual: customers send money and submit a TrxID for you to verify.">
                  <select
                    className={inputCls}
                    value={channel.mode}
                    onChange={(e) => setChannel({ ...channel, mode: e.target.value as "manual" | "gateway" })}
                  >
                    <option value="manual">Manual (send money + TrxID)</option>
                    <option value="gateway">Gateway (automated)</option>
                  </select>
                </FormRow>
                <FormRow label={`${label} number`} hint={channel.mode === "manual" ? "Shown to customers at checkout." : "Not needed in gateway mode."}>
                  <input
                    className={inputCls}
                    value={channel.number}
                    onChange={(e) => setChannel({ ...channel, number: e.target.value })}
                    placeholder="01XXXXXXXXX"
                  />
                </FormRow>
              </FormGrid>
              <FormRow label="Customer-facing note">
                <input className={inputCls} value={channel.note} onChange={(e) => setChannel({ ...channel, note: e.target.value })} />
              </FormRow>
            </div>
          ) : null}
        </div>
      ))}

      <div className="flex items-start gap-3 border border-gold-300 bg-gold-500/10 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7a5f22]" aria-hidden />
        <p className="text-sm text-[#7a5f22]">
          Gateway mode uses the BKASH_*/NAGAD_* credentials configured in the server environment (.env.local) —
          there are no secret keys to manage here.
        </p>
      </div>

      <SaveBar pending={pending} onSave={() => save("payment", { cod, bkash, nagad })} />
    </div>
  );
}

/* ---------------------------- Trust badges ---------------------------- */

function TrustBadgesTab({ initial }: { initial: TrustBadgesPayload }) {
  const { pending, error, save } = useSaver();
  const [badges, setBadges] = useState(
    initial.badges.length === 4
      ? initial.badges
      : [
          { icon: "truck", title: "", subtitle: "" },
          { icon: "shield", title: "", subtitle: "" },
          { icon: "headset", title: "", subtitle: "" },
          { icon: "lock", title: "", subtitle: "" },
        ]
  );

  function update(i: number, patch: Partial<TrustBadgesPayload["badges"][number]>) {
    setBadges(badges.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  }

  return (
    <div className="max-w-3xl">
      <ErrorNote error={error} />
      <ul className="space-y-4">
        {badges.map((badge, i) => (
          <li key={i} className="grid gap-3 border border-line bg-white p-4 sm:grid-cols-[10rem_1fr_1fr]">
            <FormRow label={`Badge ${i + 1} icon`}>
              <select
                className={inputCls}
                value={badge.icon}
                onChange={(e) => update(i, { icon: e.target.value as TrustBadgesPayload["badges"][number]["icon"] })}
                aria-label={`Badge ${i + 1} icon`}
              >
                {TRUST_BADGE_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Title">
              <input className={inputCls} value={badge.title} onChange={(e) => update(i, { title: e.target.value })} aria-label={`Badge ${i + 1} title`} />
            </FormRow>
            <FormRow label="Subtitle">
              <input className={inputCls} value={badge.subtitle} onChange={(e) => update(i, { subtitle: e.target.value })} aria-label={`Badge ${i + 1} subtitle`} />
            </FormRow>
          </li>
        ))}
      </ul>
      <SaveBar pending={pending} onSave={() => save("trust_badges", { badges })} />
    </div>
  );
}

/* ------------------------------- Footer ------------------------------- */

function FooterTab({ initial }: { initial: FooterPayload }) {
  const { pending, error, save } = useSaver();
  const [about, setAbout] = useState(initial.about);
  const [copyright, setCopyright] = useState(initial.copyright);
  const [showNewsletter, setShowNewsletter] = useState(initial.showNewsletter);
  const [columns, setColumns] = useState(
    initial.columns.length ? initial.columns : [{ title: "", links: [{ label: "", url: "" }] }]
  );

  function updateColumn(i: number, patch: Partial<FooterPayload["columns"][number]>) {
    setColumns(columns.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  }

  return (
    <div className="max-w-3xl">
      <ErrorNote error={error} />

      <FormRow label="About text" hint="Short paragraph in the footer’s first column.">
        <textarea className={`${inputCls} min-h-24 resize-y`} value={about} onChange={(e) => setAbout(e.target.value)} />
      </FormRow>

      <div className="mt-5">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Link columns ({columns.length}/4)
        </p>
        <ul className="space-y-4">
          {columns.map((column, i) => (
            <li key={i} className="border border-line bg-white p-4">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <FormRow label={`Column ${i + 1} title`} required>
                    <input className={inputCls} value={column.title} onChange={(e) => updateColumn(i, { title: e.target.value })} />
                  </FormRow>
                </div>
                <button
                  type="button"
                  onClick={() => setColumns(columns.filter((_, j) => j !== i))}
                  disabled={columns.length <= 1}
                  aria-label={`Remove column ${i + 1}`}
                  className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-red-600 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <ul className="mt-3 space-y-2">
                {column.links.map((link, li) => (
                  <li key={li} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                    <input
                      className={inputCls}
                      value={link.label}
                      onChange={(e) =>
                        updateColumn(i, {
                          links: column.links.map((l, j) => (j === li ? { ...l, label: e.target.value } : l)),
                        })
                      }
                      placeholder="Label"
                      aria-label={`Column ${i + 1} link ${li + 1} label`}
                    />
                    <input
                      className={inputCls}
                      value={link.url}
                      onChange={(e) =>
                        updateColumn(i, {
                          links: column.links.map((l, j) => (j === li ? { ...l, url: e.target.value } : l)),
                        })
                      }
                      placeholder="/pages/about"
                      aria-label={`Column ${i + 1} link ${li + 1} URL`}
                    />
                    <button
                      type="button"
                      onClick={() => updateColumn(i, { links: column.links.filter((_, j) => j !== li) })}
                      aria-label={`Column ${i + 1} remove link ${li + 1}`}
                      className="flex w-11 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-red-600 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => updateColumn(i, { links: [...column.links, { label: "", url: "" }] })}
                className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline"
              >
                + Add link
              </button>
            </li>
          ))}
        </ul>
        {columns.length < 4 ? (
          <button
            type="button"
            onClick={() => setColumns([...columns, { title: "", links: [{ label: "", url: "" }] }])}
            className="mt-3 inline-flex items-center gap-1.5 border border-ink px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Add column
          </button>
        ) : null}
      </div>

      <div className="mt-5">
        <FormRow label="Copyright line">
          <input className={inputCls} value={copyright} onChange={(e) => setCopyright(e.target.value)} />
        </FormRow>
      </div>

      <div className="mt-5 border border-line bg-white p-4">
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink">
            Newsletter signup band
            <span className="mt-0.5 block text-xs text-muted">
              Shows the “Join the Zevar Circle” form above the footer columns. Subscribers are always collected in Admin → Newsletter.
            </span>
          </span>
          <Toggle checked={showNewsletter} onChange={setShowNewsletter} label="Show footer newsletter band" />
        </label>
      </div>

      <SaveBar pending={pending} onSave={() => save("footer", { about, columns, copyright, showNewsletter })} />
    </div>
  );
}
