"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface ChipSource {
  label: string;
  title: string;
  url: string;
  locator?: string;
  checkedOn: string;
}

// A small label on a fact. Tap it to see exactly where the fact comes from.
export default function SourceChip({ source }: { source: ChipSource }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  return (
    <span ref={root} className="inline-block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panel}
        className="d-chip"
      >
        <span aria-hidden="true">↗</span> {source.label}
      </button>
      {open && (
        <span id={panel} role="note" className="d-note">
          {source.title}{source.locator ? `, ${source.locator}` : ""}. Checked {source.checkedOn}.{" "}
          <a href={source.url} target="_blank" rel="noopener noreferrer">Open original</a>
        </span>
      )}
    </span>
  );
}

