"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/utils";
import { deleteCmsPage, saveCmsPage, toggleCmsPage } from "@/lib/actions/admin/content";
import type { CmsPagePayload } from "@/lib/actions/admin/types";
import { RowToggle, Toggle } from "@/components/admin/toggle";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Modal } from "@/components/admin/modal";
import { FormGrid, FormRow } from "@/components/admin/ui";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export interface PageRow {
  id: number;
  title: string;
  slug: string;
  content: string;
  isActive: boolean;
  updatedAt: string;
}

export function PagesManager({ pages }: { pages: PageRow[] }) {
  const [editing, setEditing] = useState<CmsPagePayload | null>(null);
  const [open, setOpen] = useState(false);

  function openCreate() {
    setEditing({ title: "", slug: "", content: "", isActive: true });
    setOpen(true);
  }

  function openEdit(row: PageRow) {
    setEditing({ id: row.id, title: row.title, slug: row.slug, content: row.content, isActive: row.isActive });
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
          New page
        </button>
      </div>

      <ul className="divide-y divide-line border border-line bg-white">
        {pages.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">
            No pages yet — create “About”, “Contact”, “Privacy policy” etc.
          </li>
        ) : null}
        {pages.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{row.title}</p>
              <p className="truncate text-xs text-muted">/pages/{row.slug} · updated {row.updatedAt}</p>
            </div>
            <RowToggle
              id={row.id}
              value={row.isActive}
              action={toggleCmsPage}
              label={`${row.isActive ? "Hide" : "Publish"} ${row.title}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(row)}
                aria-label={`Edit ${row.title}`}
                className="flex h-8 w-8 items-center justify-center border border-line text-muted transition-colors hover:border-emerald-900 hover:text-emerald-900"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
              </button>
              <ConfirmButton
                id={row.id}
                action={deleteCmsPage}
                confirm={`Delete the page “${row.title}”?`}
                ariaLabel={`Delete ${row.title}`}
                className="h-8 w-8"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <PageModal open={open} onClose={() => setOpen(false)} payload={editing} />
    </div>
  );
}

function PageModal({
  open,
  onClose,
  payload,
}: {
  open: boolean;
  onClose: () => void;
  payload: CmsPagePayload | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [content, setContent] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loadedFor, setLoadedFor] = useState<number | "new" | null>(null);

  const key = payload ? (payload.id ?? "new") : null;
  if (open && payload && key !== loadedFor) {
    setLoadedFor(payload.id ?? "new");
    setTitle(payload.title);
    setSlug(payload.slug);
    setSlugLocked(Boolean(payload.id));
    setContent(payload.content);
    setIsActive(payload.isActive);
    setError(null);
  }
  if (!open && loadedFor !== null) setLoadedFor(null);

  function save() {
    if (!payload) return;
    setError(null);
    startTransition(async () => {
      const res = await saveCmsPage({
        ...payload,
        title: title.trim(),
        slug: slug.trim(),
        content,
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
      title={payload?.id ? `Edit “${payload.title}”` : "New page"}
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
        <FormRow label="Title" required>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugLocked) setSlug(slugify(e.target.value));
            }}
            required
            maxLength={200}
          />
        </FormRow>
        <FormRow label="URL slug" required hint="Page will live at /pages/{slug}.">
          <input
            className={inputCls}
            value={slug}
            onChange={(e) => {
              setSlugLocked(true);
              setSlug(e.target.value);
            }}
            required
          />
        </FormRow>
      </FormGrid>

      <div className="mt-4">
        <FormRow label="Content" hint="Plain paragraphs or markdown-style text.">
          <textarea
            className={`${inputCls} min-h-72 resize-y font-mono text-[13px]`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-label="Page content"
          />
        </FormRow>
      </div>

      <div className="mt-4 flex items-center justify-between border border-line bg-cream/40 px-4 py-3">
        <span className="text-sm text-ink">Published</span>
        <Toggle checked={isActive} onChange={setIsActive} label="Page published" />
      </div>
    </Modal>
  );
}
