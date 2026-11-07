"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteHeroSlide,
  saveHeroSlide,
  toggleHeroSlide,
} from "@/lib/actions/admin/content";
import type { HeroSlidePayload } from "@/lib/actions/admin/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { FormGrid, FormRow, Thumb } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export interface HeroSlideRow extends HeroSlidePayload {
  id: number;
}

export function HeroSlidesManager({ slides }: { slides: HeroSlideRow[] }) {
  const [editing, setEditing] = useState<HeroSlidePayload | null>(null);
  const [open, setOpen] = useState(false);

  function openCreate() {
    setEditing({
      eyebrow: "",
      title: "",
      subtitle: "",
      ctaLabel: "Shop Now",
      ctaUrl: "/collections/all",
      image: "",
      mobileImage: null,
      sortOrder: slides.length,
      isActive: true,
    });
    setOpen(true);
  }

  function openEdit(row: HeroSlideRow) {
    setEditing({
      id: row.id,
      eyebrow: row.eyebrow,
      title: row.title,
      subtitle: row.subtitle,
      ctaLabel: row.ctaLabel,
      ctaUrl: row.ctaUrl,
      image: row.image,
      mobileImage: row.mobileImage,
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    });
    setOpen(true);
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-emerald-900 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add slide
        </button>
      </div>

      <ul className="divide-y divide-line border border-line bg-white">
        {slides.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">No slides yet — the hero will be empty.</li>
        ) : null}
        {slides.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60">
            <Thumb src={row.image} alt="" className="h-14 w-20 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{row.title}</p>
              <p className="truncate text-xs text-muted">
                {row.eyebrow ? `${row.eyebrow} · ` : ""}CTA “{row.ctaLabel}” → {row.ctaUrl} · order {row.sortOrder}
              </p>
            </div>
            <RowToggle
              id={row.id}
              value={row.isActive}
              action={toggleHeroSlide}
              label={`${row.isActive ? "Hide" : "Show"} slide ${row.title}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={`Edit slide ${row.title}`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <ConfirmButton
                id={row.id}
                action={deleteHeroSlide}
                confirm={`Delete the slide “${row.title}”?`}
                ariaLabel={`Delete slide ${row.title}`}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <SlideModal open={open} onClose={() => setOpen(false)} payload={editing} count={slides.length} />
    </div>
  );
}

function SlideModal({
  open,
  onClose,
  payload,
  count,
}: {
  open: boolean;
  onClose: () => void;
  payload: HeroSlidePayload | null;
  count: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [eyebrow, setEyebrow] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Shop Now");
  const [ctaUrl, setCtaUrl] = useState("/collections/all");
  const [image, setImage] = useState<string[]>([]);
  const [mobileImage, setMobileImage] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setEyebrow(payload.eyebrow ?? "");
    setTitle(payload.title);
    setSubtitle(payload.subtitle ?? "");
    setCtaLabel(payload.ctaLabel);
    setCtaUrl(payload.ctaUrl);
    setImage(payload.image ? [payload.image] : []);
    setMobileImage(payload.mobileImage ? [payload.mobileImage] : []);
    setSortOrder(String(payload.sortOrder));
    setIsActive(payload.isActive);
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveHeroSlide({
        ...payload,
        eyebrow,
        title: title.trim(),
        subtitle,
        ctaLabel: ctaLabel.trim() || "Shop Now",
        ctaUrl: ctaUrl.trim(),
        image: image[0] ?? "",
        mobileImage: mobileImage[0] ?? null,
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
      title={payload?.id ? `Edit “${payload.title}”` : "New hero slide"}
      size="lg"
      footer={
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
            <Save className="h-3.5 w-3.5" aria-hidden />
            Save
          </button>
        </>
      }
    >
      {error ? (
        <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <FormGrid>
        <FormRow label="Eyebrow" hint="Small line above the title.">
          <input className={inputCls} value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} maxLength={120} />
        </FormRow>
        <FormRow label="Title" required>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        </FormRow>
        <FormRow label="Subtitle">
          <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={255} />
        </FormRow>
        <FormRow label="CTA label" required>
          <input className={inputCls} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} maxLength={60} />
        </FormRow>
        <FormRow label="CTA link" required>
          <input className={inputCls} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} maxLength={255} />
        </FormRow>
        <FormRow label="Sort order" hint={payload?.id == null ? `${count} = shown last` : undefined}>
          <input className={inputCls} type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </FormRow>
      </FormGrid>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <ImageUploader
          value={image}
          onChange={setImage}
          label="Desktop image (required)"
          max={1}
          aspect="aspect-[16/9]"
        />
        <ImageUploader
          value={mobileImage}
          onChange={setMobileImage}
          label="Mobile image (optional)"
          max={1}
          aspect="aspect-[4/5]"
        />
      </div>

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Active in slideshow</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Slide active" />
      </div>
    </Modal>
  );
}
