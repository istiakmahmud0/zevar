"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteMegaGroup,
  deleteMegaLink,
  deleteMegaMenu,
  deleteMegaPromo,
  moveMegaGroup,
  moveMegaLink,
  saveMegaGroup,
  saveMegaLink,
  saveMegaMenu,
  saveMegaPromo,
  toggleMegaMenu,
} from "@/lib/actions/admin/content";
import type {
  MegaGroupPayload,
  MegaLinkPayload,
  MegaMenuPayload,
  MegaPromoPayload,
} from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { FormGrid, FormRow, Thumb } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export interface MenuData {
  id: number;
  title: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
  groups: { id: number; title: string; sortOrder: number; links: LinkData[] }[];
  promos: { id: number; title: string; ctaLabel: string; url: string; image: string; sortOrder: number }[];
}

export interface LinkData {
  id: number;
  label: string;
  url: string;
  colorHex: string | null;
  sortOrder: number;
}

export function MegaMenuManager({ menus }: { menus: MenuData[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(menus[0]?.id ?? null);
  const [menuModal, setMenuModal] = useState<{ open: boolean; payload: MegaMenuPayload | null }>({
    open: false,
    payload: null,
  });
  const [groupModal, setGroupModal] = useState<{ open: boolean; payload: MegaGroupPayload | null }>({
    open: false,
    payload: null,
  });
  const [linkModal, setLinkModal] = useState<{ open: boolean; payload: MegaLinkPayload | null }>({
    open: false,
    payload: null,
  });
  const [promoModal, setPromoModal] = useState<{ open: boolean; payload: MegaPromoPayload | null }>({
    open: false,
    payload: null,
  });
  const [, startTransition] = useTransition();

  const selected = menus.find((m) => m.id === selectedId) ?? null;

  function run(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const res = await fn();
      if (res?.error) toast.error(res.error);
    });
  }

  return (
    <div>
      {/* Menu bar */}
      <div className="mb-6 border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Menus</span>
          {menus.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              aria-pressed={m.id === selectedId}
              className={`border px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                m.id === selectedId
                  ? "border-emerald-900 bg-emerald-900 text-white"
                  : "border-line bg-white text-muted hover:border-emerald-900 hover:text-emerald-900"
              }`}
            >
              {m.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setMenuModal({ open: true, payload: { title: "", url: "/collections/all", sortOrder: menus.length, isActive: true } })
            }
            className="ml-auto inline-flex items-center gap-1.5 bg-emerald-900 px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            New menu item
          </button>
        </div>

        {selected ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm text-muted">
            <span>
              Top-level link: <span className="text-ink">{selected.title}</span> → <span className="text-ink">{selected.url}</span>
            </span>
            <RowToggle
              id={selected.id}
              value={selected.isActive}
              action={toggleMegaMenu}
              label={`${selected.isActive ? "Hide" : "Show"} ${selected.title}`}
            />
            <button
              type="button"
              onClick={() =>
                setMenuModal({
                  open: true,
                  payload: {
                    id: selected.id,
                    title: selected.title,
                    url: selected.url,
                    sortOrder: selected.sortOrder,
                    isActive: selected.isActive,
                  },
                })
              }
              aria-label={`Edit menu item ${selected.title}`}
              className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
            </button>
            <ConfirmButton
              id={selected.id}
              action={deleteMegaMenu}
              confirm={`Delete the “${selected.title}” menu with all its groups, links and promos?`}
              ariaLabel={`Delete menu ${selected.title}`}
              className="h-8"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
            </ConfirmButton>
          </div>
        ) : (
          <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
            No menus yet — create your first top-level menu item (e.g. “Bags”).
          </p>
        )}
      </div>

      {selected ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Groups + links */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                Dropdown groups ({selected.groups.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setGroupModal({
                    open: true,
                    payload: { menuId: selected.id, title: "", sortOrder: selected.groups.length },
                  })
                }
                className="inline-flex items-center gap-1.5 border border-ink px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Add group
              </button>
            </div>

            {selected.groups.length === 0 ? (
              <p className="border border-line bg-white px-4 py-8 text-center text-sm text-muted">
                No groups — the menu will link straight to its URL without a dropdown.
              </p>
            ) : null}

            {selected.groups.map((group, gi) => (
              <section key={group.id} className="border border-line bg-white">
                <header className="flex flex-wrap items-center gap-2 border-b border-line bg-cream/60 px-4 py-2.5">
                  <h3 className="text-sm font-semibold text-ink">{group.title}</h3>
                  <span className="text-xs text-muted">· order {group.sortOrder}</span>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => run(() => moveMegaGroup(selected.id, group.id, "up"))}
                      disabled={gi === 0}
                      aria-label={`Move group ${group.title} up`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => moveMegaGroup(selected.id, group.id, "down"))}
                      disabled={gi === selected.groups.length - 1}
                      aria-label={`Move group ${group.title} down`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGroupModal({
                          open: true,
                          payload: { id: group.id, menuId: selected.id, title: group.title, sortOrder: group.sortOrder },
                        })
                      }
                      aria-label={`Edit group ${group.title}`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-emerald-900 hover:text-emerald-900"
                    >
                      <Pencil className="h-3 w-3" aria-hidden />
                    </button>
                    <ConfirmButton
                      id={group.id}
                      action={deleteMegaGroup}
                      confirm={`Delete group “${group.title}” and its links?`}
                      ariaLabel={`Delete group ${group.title}`}
                      className="h-7 w-7"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden />
                    </ConfirmButton>
                  </div>
                </header>

                <ul className="divide-y divide-line">
                  {group.links.length === 0 ? (
                    <li className="px-4 py-3 text-sm text-muted">No links in this group yet.</li>
                  ) : null}
                  {group.links.map((link, li) => (
                    <li key={link.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                      {link.colorHex ? (
                        <span
                          aria-hidden
                          className="h-4 w-4 shrink-0 border border-line"
                          style={{ backgroundColor: link.colorHex }}
                        />
                      ) : null}
                      <span className="text-sm text-ink">{link.label}</span>
                      <span className="min-w-0 flex-1 truncate text-xs text-muted">{link.url}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => run(() => moveMegaLink(group.id, link.id, "up"))}
                          disabled={li === 0}
                          aria-label={`Move link ${link.label} up`}
                          className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => run(() => moveMegaLink(group.id, link.id, "down"))}
                          disabled={li === group.links.length - 1}
                          aria-label={`Move link ${link.label} down`}
                          className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setLinkModal({
                              open: true,
                              payload: {
                                id: link.id,
                                groupId: group.id,
                                label: link.label,
                                url: link.url,
                                colorHex: link.colorHex,
                                sortOrder: link.sortOrder,
                              },
                            })
                          }
                          aria-label={`Edit link ${link.label}`}
                          className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-emerald-900 hover:text-emerald-900"
                        >
                          <Pencil className="h-3 w-3" aria-hidden />
                        </button>
                        <ConfirmButton
                          id={link.id}
                          action={deleteMegaLink}
                          confirm={`Remove link “${link.label}”?`}
                          ariaLabel={`Delete link ${link.label}`}
                          className="h-7 w-7"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden />
                        </ConfirmButton>
                      </div>
                    </li>
                  ))}
                </ul>

                <footer className="border-t border-line px-4 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLinkModal({
                        open: true,
                        payload: {
                          groupId: group.id,
                          label: "",
                          url: "/collections/all",
                          colorHex: null,
                          sortOrder: group.links.length,
                        },
                      })
                    }
                    className="text-xs font-medium uppercase tracking-[0.14em] text-emerald-900 hover:underline"
                  >
                    + Add link to “{group.title}”
                  </button>
                </footer>
              </section>
            ))}
          </div>

          {/* Promos */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                Promos ({selected.promos.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setPromoModal({
                    open: true,
                    payload: {
                      menuId: selected.id,
                      title: "",
                      ctaLabel: "Shop Now",
                      url: "/collections/all",
                      image: "",
                      sortOrder: selected.promos.length,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 border border-ink px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Add promo
              </button>
            </div>

            {selected.promos.length === 0 ? (
              <p className="border border-line bg-white px-4 py-6 text-center text-sm text-muted">
                Promos are the image cards shown on the right of the dropdown.
              </p>
            ) : null}

            {selected.promos.map((promo) => (
              <div key={promo.id} className="border border-line bg-white">
                <Thumb src={promo.image} alt="" className="h-28 w-full" />
                <div className="p-3">
                  <p className="text-sm font-medium text-ink">{promo.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    “{promo.ctaLabel}” → {promo.url}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPromoModal({
                          open: true,
                          payload: {
                            id: promo.id,
                            menuId: selected.id,
                            title: promo.title,
                            ctaLabel: promo.ctaLabel,
                            url: promo.url,
                            image: promo.image,
                            sortOrder: promo.sortOrder,
                          },
                        })
                      }
                      aria-label={`Edit promo ${promo.title}`}
                      className="flex h-7 w-7 items-center justify-center border border-line text-muted hover:border-emerald-900 hover:text-emerald-900"
                    >
                      <Pencil className="h-3 w-3" aria-hidden />
                    </button>
                    <ConfirmButton
                      id={promo.id}
                      action={deleteMegaPromo}
                      confirm={`Remove promo “${promo.title}”?`}
                      ariaLabel={`Delete promo ${promo.title}`}
                      className="h-7 w-7"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden />
                    </ConfirmButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Modals */}
      <MenuModal
        open={menuModal.open}
        onClose={() => setMenuModal({ open: false, payload: null })}
        payload={menuModal.payload}
      />
      <GroupModal
        open={groupModal.open}
        onClose={() => setGroupModal({ open: false, payload: null })}
        payload={groupModal.payload}
      />
      <LinkModal
        open={linkModal.open}
        onClose={() => setLinkModal({ open: false, payload: null })}
        payload={linkModal.payload}
      />
      <PromoModal
        open={promoModal.open}
        onClose={() => setPromoModal({ open: false, payload: null })}
        payload={promoModal.payload}
      />
    </div>
  );
}

/* ------------------------------ modals ------------------------------ */

function modalKey(payload: { id?: number } | null): number | "new" | null {
  return payload ? (payload.id ?? "new") : null;
}

function MenuModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: MegaMenuPayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = modalKey(payload);
  if (open && payload && key !== loadedFor) {
    setLoadedFor(key);
    setTitle(payload.title);
    setUrl(payload.url);
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    startTransition(async () => {
      const res = await saveMegaMenu({
        ...payload,
        title: title.trim(),
        url: url.trim(),
        sortOrder: Number(sortOrder || 0),
        isActive,
      });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Saved.");
        onClose();
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payload?.id ? "Edit menu item" : "New menu item"}
      footer={saveFooter(onClose, save, pending)}
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <FormGrid>
        <FormRow label="Label" required hint="Shown in the header bar.">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} />
        </FormRow>
        <FormRow label="Link" required>
          <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} required />
        </FormRow>
        <FormRow label="Sort order">
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>
      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Visible in header</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Menu visible" />
      </div>
    </Modal>
  );
}

function GroupModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: MegaGroupPayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = modalKey(payload);
  if (open && payload && key !== loadedFor) {
    setLoadedFor(key);
    setTitle(payload.title);
    setSortOrder(String(payload.sortOrder));
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    startTransition(async () => {
      const res = await saveMegaGroup({ ...payload, title: title.trim(), sortOrder: Number(sortOrder || 0) });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Saved.");
        onClose();
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payload?.id ? "Edit group" : "New group"}
      footer={saveFooter(onClose, save, pending)}
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <FormGrid>
        <FormRow label="Group title" required hint="Column heading inside the dropdown.">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
        </FormRow>
        <FormRow label="Sort order">
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>
    </Modal>
  );
}

function LinkModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: MegaLinkPayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [colorHex, setColorHex] = useState("#000000");
  const [withColor, setWithColor] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = modalKey(payload);
  if (open && payload && key !== loadedFor) {
    setLoadedFor(key);
    setLabel(payload.label);
    setUrl(payload.url);
    setWithColor(Boolean(payload.colorHex));
    setColorHex(payload.colorHex ?? "#000000");
    setSortOrder(String(payload.sortOrder));
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    startTransition(async () => {
      const res = await saveMegaLink({
        ...payload,
        label: label.trim(),
        url: url.trim(),
        colorHex: withColor ? colorHex.toLowerCase() : null,
        sortOrder: Number(sortOrder || 0),
      });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Saved.");
        onClose();
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payload?.id ? "Edit link" : "New link"}
      footer={saveFooter(onClose, save, pending)}
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <FormGrid>
        <FormRow label="Label" required>
          <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} required maxLength={140} />
        </FormRow>
        <FormRow label="URL" required>
          <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} required />
        </FormRow>
        <FormRow label="Sort order">
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>
      <div className="mt-4 border border-line bg-cream/40 px-4 py-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={withColor}
            onChange={(e) => setWithColor(e.target.checked)}
            className="h-4 w-4 accent-[#0b3c2e]"
          />
          Show a color swatch next to this link (for color facets)
        </label>
        {withColor ? (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              aria-label="Swatch color"
              className="h-9 w-14 cursor-pointer border border-line bg-white"
            />
            <input
              className={`${inputCls} w-28`}
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              aria-label="Swatch hex value"
            />
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function PromoModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: MegaPromoPayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Shop Now");
  const [url, setUrl] = useState("");
  const [image, setImage] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState("0");
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = modalKey(payload);
  if (open && payload && key !== loadedFor) {
    setLoadedFor(key);
    setTitle(payload.title);
    setCtaLabel(payload.ctaLabel);
    setUrl(payload.url);
    setImage(payload.image ? [payload.image] : []);
    setSortOrder(String(payload.sortOrder));
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    startTransition(async () => {
      const res = await saveMegaPromo({
        ...payload,
        title: title.trim(),
        ctaLabel: ctaLabel.trim() || "Shop Now",
        url: url.trim(),
        image: image[0] ?? "",
        sortOrder: Number(sortOrder || 0),
      });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Saved.");
        onClose();
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payload?.id ? "Edit promo" : "New promo"}
      footer={saveFooter(onClose, save, pending)}
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <FormGrid>
        <FormRow label="Title" required>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
        </FormRow>
        <FormRow label="CTA label" required>
          <input className={inputCls} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} maxLength={60} />
        </FormRow>
        <FormRow label="CTA link" required>
          <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} required />
        </FormRow>
        <FormRow label="Sort order">
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>
      <div className="mt-4">
        <ImageUploader
          value={image}
          onChange={setImage}
          label="Promo image"
          max={1}
          aspect="aspect-[4/3]"
        />
      </div>
    </Modal>
  );
}

function saveFooter(onClose: () => void, save: () => void, pending: boolean) {
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="inline-flex items-center gap-2 bg-emerald-900 px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Saving…" : <Save className="h-3.5 w-3.5" aria-hidden />}
        Save
      </button>
    </>
  );
}
