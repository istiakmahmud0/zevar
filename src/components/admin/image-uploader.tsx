"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Loader2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_FILE_MB = 5;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/**
 * Image upload + ordered URL list. Uploads go to POST /api/admin/upload.
 * First image is the primary image. Also supports adding images by URL.
 * `max` (default Infinity) caps the list; when 1, new uploads replace the image.
 */
export function ImageUploader({
  value,
  onChange,
  label = "Images",
  max,
  aspect = "aspect-[4/5]",
  hint,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  max?: number;
  aspect?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState("");

  const limit = max ?? Infinity;
  const full = value.length >= limit;

  async function uploadFiles(files: FileList | File[]) {
    setError(null);
    const list = Array.from(files).filter((f) => ACCEPTED.includes(f.type));
    if (list.length === 0) {
      setError("Only JPEG, PNG or WebP images are allowed.");
      return;
    }
    const tooBig = list.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than ${MAX_FILE_MB}MB.`);
      return;
    }
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of list) {
        const fd = new FormData();
        fd.append("image", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error ?? "Upload failed.");
        }
        urls.push(json.url);
      }
      onChange(limit === 1 ? urls.slice(0, 1) : [...value, ...urls].slice(0, limit));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addUrl() {
    const url = urlInput.trim();
    if (!url) return;
    onChange(limit === 1 ? [url] : [...value, url].slice(0, limit));
    setUrlInput("");
    setError(null);
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...value];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {label}
        {limit === 1 ? "" : value.length > 0 ? ` (${value.length})` : ""}
      </p>

      <div
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-4 py-6 text-center transition-colors",
          dragOver ? "border-emerald-900 bg-emerald-50" : "border-line bg-cream/50 hover:border-emerald-900",
          (full || uploading) && "pointer-events-none opacity-60"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!full) uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => !full && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label={`Upload ${label.toLowerCase()} — drag and drop or click to browse`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!full) inputRef.current?.click();
          }
        }}
      >
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin text-emerald-900" aria-hidden />
        ) : (
          <Upload className="h-5 w-5 text-muted" aria-hidden />
        )}
        <p className="text-xs text-muted">
          {uploading
            ? "Uploading…"
            : full
              ? `Limit reached (${limit} image${limit === 1 ? "" : "s"})`
              : "Drag & drop or click to upload — JPEG/PNG/WebP, max 5MB"}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          multiple={limit !== 1}
          className="hidden"
          onChange={(e) => e.target.files && uploadFiles(e.target.files)}
        />
      </div>

      <div className="mt-2 flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addUrl();
              }
            }}
            placeholder={limit === 1 ? "…or paste an image URL" : "…or paste an image URL"}
            aria-label={`Add ${label.toLowerCase()} by URL`}
            className="w-full border border-line bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-emerald-900 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          disabled={full}
          className="inline-flex items-center gap-1.5 border border-ink px-3 py-2 text-xs uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" aria-hidden />
          Add URL
        </button>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      ) : null}
      {hint ? <p className="mt-2 text-xs text-muted">{hint}</p> : null}

      {value.length > 0 ? (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" aria-label={`${label} order`}>
          {value.map((url, i) => (
            <li key={`${url}-${i}`} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${label} ${i + 1}`}
                className={cn("w-full border border-line object-cover", aspect)}
              />
              <span className="absolute left-1 top-1 bg-ink/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                {i + 1}
                {i === 0 ? " · primary" : ""}
              </span>
              <div className="mt-1 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label={`Move image ${i + 1} up`}
                    className="flex h-6 w-6 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === value.length - 1}
                    aria-label={`Move image ${i + 1} down`}
                    className="flex h-6 w-6 items-center justify-center border border-line text-muted hover:border-ink hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  aria-label={`Remove image ${i + 1}`}
                  className="flex h-6 w-6 items-center justify-center border border-line text-muted hover:border-red-600 hover:text-red-600"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
