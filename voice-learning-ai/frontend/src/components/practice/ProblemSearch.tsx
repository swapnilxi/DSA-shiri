"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";

export function ProblemSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="arena-search">
      <Search size={18} aria-hidden="true" />
      <input
        ref={input}
        type="search"
        aria-label="Search problems"
        placeholder="Search problems"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => {
          onChange("");
          input.current?.focus();
        }}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
