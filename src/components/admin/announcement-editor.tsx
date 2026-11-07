"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveAnnouncement } from "@/lib/actions/admin/content";

const inputCls =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-emerald-900 focus:outline-none";

export function AnnouncementEditor({
  initialMessages,
  initialSpeed,
}: {
  initialMessages: string[];
  initialSpeed: number;
}) {
  const [pending, startTransition] = useTransition();
  const [messages, setMessages] = useState<string[]>(initialMessages.length ? initialMessages : [""]);
  const [speed, setSpeed] = useState(String(initialSpeed));
  const [error, setError] = useState<string | null>(null);

  function update(i: number, value: string) {
    setMessages(messages.map((m, j) => (j === i ? value : m)));
  }

  function save() {
    setError(null);
    const cleaned = messages.map((m) => m.trim()).filter(Boolean);
    startTransition(async () => {
      const res = await saveAnnouncement({ messages: cleaned, speedSeconds: Number(speed || 5) });
      if (res?.error) setError(res.error);
      else {
        toast.success(res?.success ?? "Announcement bar updated.");
        setMessages(cleaned.length ? cleaned : [""]);
      }
    });
  }

  return (
    <div className="max-w-2xl space-y-5">
      {error ? (
        <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Rotating messages ({messages.length}/6)
        </p>
        <ul className="space-y-2">
          {messages.map((msg, i) => (
            <li key={i} className="flex gap-2">
              <input
                className={inputCls}
                value={msg}
                onChange={(e) => update(i, e.target.value)}
                placeholder="e.g. Free delivery on orders over ৳4,999"
                aria-label={`Announcement message ${i + 1}`}
              />
              <button
                type="button"
                onClick={() => setMessages(messages.filter((_, j) => j !== i))}
                disabled={messages.length <= 1}
                aria-label={`Remove message ${i + 1}`}
                className="flex w-11 shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-red-600 hover:text-red-600 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        {messages.length < 6 ? (
          <button
            type="button"
            onClick={() => setMessages([...messages, ""])}
            className="mt-2 inline-flex items-center gap-1.5 border border-ink px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Add message
          </button>
        ) : null}
      </div>

      <div className="max-w-48">
        <label htmlFor="speed" className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
          Seconds per message
        </label>
        <input
          id="speed"
          className={inputCls}
          type="number"
          min={3}
          max={30}
          value={speed}
          onChange={(e) => setSpeed(e.target.value)}
        />
      </div>

      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="inline-flex items-center gap-2 bg-emerald-900 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
        {pending ? "Saving…" : "Save announcement"}
      </button>
    </div>
  );
}
