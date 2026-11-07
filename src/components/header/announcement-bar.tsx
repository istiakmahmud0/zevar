"use client";

import { useEffect, useState } from "react";
import type { AnnouncementSettings } from "@/lib/settings";

/**
 * Emerald announcement bar with auto-rotating messages.
 * Rotation is disabled for users who prefer reduced motion.
 */
export function AnnouncementBar({ announcement }: { announcement: AnnouncementSettings }) {
  const messages = announcement.messages.filter((m) => typeof m === "string" && m.length > 0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seconds = Math.max(3, announcement.speedSeconds || 5);
    const id = setInterval(() => setIndex((i) => (i + 1) % messages.length), seconds * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- length is stable for rotation
  }, [messages.length, announcement.speedSeconds]);

  if (messages.length === 0) return null;
  const message = messages[Math.min(index, messages.length - 1)];

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="flex h-9 items-center justify-center bg-emerald-900 px-4"
    >
      <p
        key={index}
        className="animate-fade-in truncate text-center text-[11px] uppercase tracking-[0.2em] text-white"
      >
        {message}
      </p>
    </div>
  );
}
