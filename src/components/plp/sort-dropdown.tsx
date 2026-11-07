"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { SORT_OPTIONS, type PlpSort } from "./filters";

export interface SortDropdownProps {
  value: PlpSort;
  onChange: (sort: PlpSort) => void;
}

/** Accessible custom sort listbox: button + role="listbox" popup. */
export function SortDropdown({ value, onChange }: SortDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selectedLabel = SORT_OPTIONS.find((o) => o.value === value)?.label ?? "Featured";

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  // move focus into the list when it opens so keyboard input works
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  function openMenu() {
    const i = SORT_OPTIONS.findIndex((o) => o.value === value);
    setActiveIndex(i >= 0 ? i : 0);
    setOpen(true);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function select(index: number) {
    const option = SORT_OPTIONS[index];
    if (option) onChange(option.value);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => Math.min(SORT_OPTIONS.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(SORT_OPTIONS.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        select(activeIndex);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? close() : openMenu())}
        className="flex items-center gap-2 border border-line px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink"
      >
        <span className="text-muted">Sort:</span>
        <span>{selectedLabel}</span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Sort products"
          tabIndex={-1}
          className="absolute right-0 top-full z-40 mt-1 w-64 border border-line bg-white py-1 shadow-[0_16px_40px_rgba(20,20,20,0.12)] focus:outline-none"
        >
          {SORT_OPTIONS.map((option, i) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={`${listId}-option-${i}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => select(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-xs tracking-wide text-ink",
                  i === activeIndex && "bg-cream",
                  isSelected && "font-medium"
                )}
              >
                {option.label}
                {isSelected && <Check className="h-3.5 w-3.5 text-gold-500" aria-hidden />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
