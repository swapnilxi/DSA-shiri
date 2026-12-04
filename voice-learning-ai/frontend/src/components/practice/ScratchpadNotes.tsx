"use client";

import { useEffect, useState } from "react";

export function ScratchpadNotes({ storageKey }: { storageKey: string }) {
  const [notes, setNotes] = useState("");
  const [canSave, setCanSave] = useState(true);

  useEffect(() => {
    try {
      setNotes(localStorage.getItem(storageKey) ?? "");
    } catch {
      setCanSave(false);
    }
  }, [storageKey]);

  return (
    <section className="arena-surface space-y-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="practice-scratchpad" className="text-lg font-semibold">Scratchpad</label>
        <span className="text-sm text-text-muted">{canSave ? "Saved on this device" : "Local storage unavailable"}</span>
      </div>
      <textarea
        id="practice-scratchpad"
        value={notes}
        onChange={(event) => {
          const value = event.target.value;
          setNotes(value);
          try {
            localStorage.setItem(storageKey, value);
            setCanSave(true);
          } catch {
            setCanSave(false);
          }
        }}
        placeholder="Outline your approach and edge cases…"
        rows={9}
        className="block w-full resize-y rounded-xl border border-border-subtle bg-surface-2/60 p-3 leading-relaxed"
      />
    </section>
  );
}
